const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { signToken } = require("../utils/jwt");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/signup
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email aur password sab zaroori hain." });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: "Kripya valid email address daalein." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password kam se kam 6 characters ka hona chahiye." });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: "Is email se account already exist karta hai. Login karein." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      usage: { date: new Date().toISOString().slice(0, 10), count: 0 },
    });

    const token = signToken(user._id);

    res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Signup fail hua. Kripya dobara try karein." });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: "Email aur password zaroori hain." });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: "Email ya password galat hai." });
    }

    const match = await user.comparePassword(password);
    if (!match) {
      return res.status(401).json({ error: "Email ya password galat hai." });
    }

    const token = signToken(user._id);

    res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login fail hua. Kripya dobara try karein." });
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

module.exports = router;
