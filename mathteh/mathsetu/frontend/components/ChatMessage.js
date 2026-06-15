"use client";

import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import Logo from "./Logo";

/**
 * Extracts a "TOPIC: ..." tag from the start of the AI's message (if present)
 * and returns { topic, body }.
 */
function extractTopic(content) {
  const match = content.match(/^\s*TOPIC:\s*(.+?)\s*(?:\n|$)/i);
  if (match) {
    const topic = match[1].trim();
    const body = content.slice(match[0].length).trimStart();
    return { topic, body };
  }
  return { topic: null, body: content };
}

export default function ChatMessage({ role, content, isStreaming }) {
  const isUser = role === "user";
  const { topic, body } = isUser ? { topic: null, body: content } : extractTopic(content);

  return (
    <div className={`flex gap-2 sm:gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="hidden sm:block mt-1">
          <Logo size={32} />
        </div>
      )}

      <div className={`max-w-[88%] sm:max-w-[75%] ${isUser ? "order-1" : ""}`}>
        {topic && (
          <div className="inline-block mb-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
            📘 {topic}
          </div>
        )}

        <div
          className={`rounded-2xl px-4 py-3 text-sm sm:text-[15px] leading-relaxed shadow-sm ${
            isUser
              ? "bg-primary-600 text-white rounded-br-sm"
              : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap break-words">{content}</p>
          ) : (
            <div className="prose-chat break-words">
              <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                {body || (isStreaming ? "" : "")}
              </ReactMarkdown>
              {isStreaming && (
                <span className="inline-flex gap-1 ml-1 align-middle">
                  <span className="typing-dot w-1.5 h-1.5 rounded-full bg-primary-500 inline-block"></span>
                  <span className="typing-dot w-1.5 h-1.5 rounded-full bg-primary-500 inline-block"></span>
                  <span className="typing-dot w-1.5 h-1.5 rounded-full bg-primary-500 inline-block"></span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
