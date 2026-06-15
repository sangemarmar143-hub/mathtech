"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import ChatMessage from "../components/ChatMessage";
import ChatInput from "../components/ChatInput";
import { useAuth } from "../context/AuthContext";
import {
  createNewChat,
  fetchChats,
  fetchChat,
  deleteChatApi,
  streamChatMessage,
} from "../lib/api";

const WELCOME_MESSAGE = {
  role: "assistant",
  content: `TOPIC: Namaste! 👋

# Namaste! Main hoon **MathSetu** 🧮

Main aapka AI Maths tutor hoon, Class 6 se 12 tak NCERT syllabus ke hisaab se.

Aap mujhse koi bhi Maths ka sawaal pooch sakte hain — Hindi mein ya English mein. Main aapko step-by-step formula ke saath samjhaunga.

**Example sawaal:**
- "Quadratic equation $x^2 - 5x + 6 = 0$ kaise solve karein?"
- "Pythagoras theorem kya hai?"
- "Explain compound interest with an example."

Upar se apni **Class select** karein aur sawaal poochna shuru karein! 😊`,
};

export default function Home() {
  const router = useRouter();
  const { user, token, loading: authLoading, refreshUser } = useAuth();

  const [theme, setTheme] = useState("light");
  const [classLevel, setClassLevel] = useState("10");
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [limitReached, setLimitReached] = useState(false);

  const messagesEndRef = useRef(null);
  const streamingContentRef = useRef("");

  // ---------- Redirect to login if not authenticated ----------
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  // ---------- Theme handling ----------
  useEffect(() => {
    const saved = localStorage.getItem("mathsetu-theme");
    const isDark =
      saved === "dark" ||
      (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setTheme(isDark ? "dark" : "light");
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("mathsetu-theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // ---------- Load chat history list ----------
  const loadChats = useCallback(async () => {
    if (!token) return;
    try {
      const data = await fetchChats(token);
      setChats(data.chats || []);
    } catch (e) {
      console.error(e);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    loadChats();
    const lastChatId = localStorage.getItem("mathsetu-active-chat");
    if (lastChatId) {
      loadChat(lastChatId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // ---------- Scroll to bottom on new messages ----------
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ---------- Chat actions ----------
  const loadChat = async (id) => {
    try {
      const chat = await fetchChat(token, id);
      const chatId = String(chat._id || chat.id);
      setActiveChatId(chatId);
      setClassLevel(chat.classLevel || "10");
      if (chat.messages && chat.messages.length > 0) {
        setMessages(chat.messages);
      } else {
        setMessages([WELCOME_MESSAGE]);
      }
      localStorage.setItem("mathsetu-active-chat", chatId);
      setSidebarOpen(false);
      setLimitReached(false);
    } catch (e) {
      console.error(e);
      setErrorMsg("Chat load nahi ho payi. Naya chat shuru karein.");
    }
  };

  const handleNewChat = async () => {
    try {
      const chat = await createNewChat(token, classLevel);
      setActiveChatId(chat.id);
      setMessages([WELCOME_MESSAGE]);
      localStorage.setItem("mathsetu-active-chat", chat.id);
      await loadChats();
      setSidebarOpen(false);
      setLimitReached(false);
    } catch (e) {
      console.error(e);
      setErrorMsg(
        "Backend se connect nahi ho paa raha. Kripya backend URL check karein (.env.local me NEXT_PUBLIC_API_URL)."
      );
    }
  };

  const handleDeleteChat = async (id) => {
    try {
      await deleteChatApi(token, id);
      if (id === activeChatId) {
        setActiveChatId(null);
        setMessages([WELCOME_MESSAGE]);
        localStorage.removeItem("mathsetu-active-chat");
      }
      await loadChats();
    } catch (e) {
      console.error(e);
    }
  };

  const handleClassChange = (newClass) => {
    setClassLevel(newClass);
  };

  const handleSend = async (text) => {
    setErrorMsg("");
    setLimitReached(false);

    let chatId = activeChatId;

    if (!chatId) {
      try {
        const chat = await createNewChat(token, classLevel);
        chatId = chat.id;
        setActiveChatId(chatId);
        localStorage.setItem("mathsetu-active-chat", chatId);
      } catch (e) {
        setErrorMsg(
          "Backend se connect nahi ho paa raha. Kripya backend URL check karein (.env.local me NEXT_PUBLIC_API_URL)."
        );
        return;
      }
    }

    setMessages((prev) => [
      ...prev,
      { role: "user", content: text },
      { role: "assistant", content: "" },
    ]);
    setIsStreaming(true);
    streamingContentRef.current = "";

    await streamChatMessage({
      token,
      chatId,
      message: text,
      classLevel,
      onChunk: (chunk) => {
        streamingContentRef.current += chunk;
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            content: streamingContentRef.current,
          };
          return updated;
        });
      },
      onDone: () => {
        setIsStreaming(false);
        loadChats();
        refreshUser();
      },
      onError: (err) => {
        setIsStreaming(false);

        if (err.code === "DAILY_LIMIT_REACHED") {
          // Remove the empty placeholder assistant message
          setMessages((prev) => prev.slice(0, -1));
          setLimitReached(true);
          refreshUser();
          return;
        }

        if (err.code === "AUTH") {
          router.push("/login");
          return;
        }

        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            content:
              streamingContentRef.current ||
              "⚠️ Maafi chahta hoon, kuch error aa gaya. Kripya dobara try karein.\n\n_(" +
                err.message +
                ")_",
          };
          return updated;
        });
      },
    });
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Loading...
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-slate-900">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={loadChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          classLevel={classLevel}
          onClassChange={handleClassChange}
          theme={theme}
          onToggleTheme={toggleTheme}
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
        />

        {!user.isPro && (
          <div className="bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-xs sm:text-sm px-4 py-1.5 text-center">
            Free plan: aaj {user.usage?.count ?? 0} / {10} sawaal use ho gaye.{" "}
            <Link href="/pricing" className="underline font-semibold">
              Pro lein — ₹99/month
            </Link>
          </div>
        )}

        {errorMsg && (
          <div className="bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm px-4 py-2 text-center">
            {errorMsg}
          </div>
        )}

        <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-4">
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.map((m, idx) => (
              <ChatMessage
                key={idx}
                role={m.role}
                content={m.content}
                isStreaming={isStreaming && idx === messages.length - 1 && m.role === "assistant"}
              />
            ))}

            {limitReached && (
              <div className="rounded-2xl border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20 p-5 text-center">
                <p className="text-2xl mb-1">🚀</p>
                <p className="font-semibold text-primary-800 dark:text-primary-200 mb-1">
                  Aapne aaj ke free sawaal complete kar liye!
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
                  Pro plan lekar unlimited sawaal poochein, sirf ₹99/month mein.
                </p>
                <Link
                  href="/pricing"
                  className="inline-block bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg px-5 py-2 text-sm transition-colors"
                >
                  Pro Plan Dekhein
                </Link>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </main>

        <ChatInput onSend={handleSend} disabled={isStreaming || limitReached} />
      </div>
    </div>
  );
}
