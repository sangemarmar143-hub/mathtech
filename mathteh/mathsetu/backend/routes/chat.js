const express = require("express");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const Chat = require("../models/Chat");
const { requireAuth } = require("../middleware/auth");
const { checkUsageLimit, FREE_DAILY_LIMIT } = require("../middleware/usageLimit");
const { buildSystemPrompt } = require("../systemPrompt");

const router = express.Router();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY || "");
const MODEL_NAME = "gemini-2.0-flash";

// All chat routes require login
router.use(requireAuth);

// Create a new chat
router.post("/new", async (req, res) => {
  try {
    const { classLevel } = req.body || {};
    const chat = await Chat.create({
      user: req.user._id,
      classLevel: classLevel || "10",
      title: "Naya Chat",
      messages: [],
    });
    res.json({ id: chat._id, classLevel: chat.classLevel, createdAt: chat.createdAt });
  } catch (err) {
    console.error("Create chat error:", err);
    res.status(500).json({ error: "Naya chat banane me error hua." });
  }
});

// List all chats for the logged-in user
router.get("/", async (req, res) => {
  try {
    const chats = await Chat.find({ user: req.user._id })
      .sort({ updatedAt: -1 })
      .select("_id classLevel title createdAt updatedAt messages");

    const summary = chats.map((c) => ({
      id: c._id,
      classLevel: c.classLevel,
      title: c.title,
      createdAt: c.createdAt,
      messageCount: c.messages.length,
    }));

    res.json({ chats: summary });
  } catch (err) {
    console.error("List chats error:", err);
    res.status(500).json({ error: "Chats list nahi ho payi." });
  }
});

// Get a single chat with full history
router.get("/:id", async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
    if (!chat) return res.status(404).json({ error: "Chat not found" });
    res.json(chat);
  } catch (err) {
    res.status(404).json({ error: "Chat not found" });
  }
});

// Update class level for a chat
router.patch("/:id/class", async (req, res) => {
  try {
    const { classLevel } = req.body || {};
    if (!classLevel) return res.status(400).json({ error: "classLevel is required" });

    const chat = await Chat.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { classLevel },
      { new: true }
    );
    if (!chat) return res.status(404).json({ error: "Chat not found" });
    res.json(chat);
  } catch (err) {
    res.status(404).json({ error: "Chat not found" });
  }
});

// Delete a chat
router.delete("/:id", async (req, res) => {
  try {
    const result = await Chat.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!result) return res.status(404).json({ error: "Chat not found" });
    res.json({ success: true });
  } catch (err) {
    res.status(404).json({ error: "Chat not found" });
  }
});

/**
 * MAIN STREAMING CHAT ROUTE
 * POST /api/chat/:id/stream
 * Body: { message: string, classLevel?: string }
 *
 * Protected by auth + daily usage limit (free plan).
 * Streams the AI response back to the client using Server-Sent Events (SSE).
 */
router.post("/:id/stream", checkUsageLimit, async (req, res) => {
  const { id } = req.params;
  const { message, classLevel } = req.body || {};

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "message is required" });
  }

  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: "Server misconfigured: GEMINI_API_KEY missing" });
  }

  try {
    let chat = await Chat.findOne({ _id: id, user: req.user._id });
    if (!chat) {
      chat = await Chat.create({
        _id: id,
        user: req.user._id,
        classLevel: classLevel || "10",
        title: "Naya Chat",
        messages: [],
      });
    }
    if (classLevel) chat.classLevel = classLevel;

    // Save user message
    chat.messages.push({ role: "user", content: message });

    // Set title from first user message if still default
    if (chat.title === "Naya Chat" && chat.messages.filter((m) => m.role === "user").length === 1) {
      chat.title = message.slice(0, 60);
    }

    await chat.save();

    // Set up SSE headers
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders?.();

    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction: buildSystemPrompt(chat.classLevel),
    });

    const historyForModel = chat.messages
      .slice(0, -1)
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

    const chatSession = model.startChat({
      history: historyForModel,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 2048,
      },
    });

    const result = await chatSession.sendMessageStream(message);

    let fullText = "";

    for await (const chunk of result.stream) {
      const chunkText = chunk.text();
      if (chunkText) {
        fullText += chunkText;
        res.write(`data: ${JSON.stringify({ text: chunkText })}\n\n`);
      }
    }

    chat.messages.push({ role: "assistant", content: fullText });
    await chat.save();

    // Send updated usage info so frontend can update counter
    const usageRemaining = req.user.isPro()
      ? null
      : Math.max(0, FREE_DAILY_LIMIT - (req.user.usage?.count || 0));

    res.write(`data: ${JSON.stringify({ done: true, usageRemaining })}\n\n`);
    res.end();
  } catch (err) {
    console.error("Gemini streaming error:", err);
    try {
      res.write(
        `data: ${JSON.stringify({
          error: "AI se jawab lene me dikkat hui. Thodi der baad try karein.",
        })}\n\n`
      );
      res.end();
    } catch (e) {
      res.end();
    }
  }
});

module.exports = router;
