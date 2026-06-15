"use client";

import Logo from "./Logo";

export default function Sidebar({
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  isOpen,
  onClose,
}) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed md:static z-40 top-0 left-0 h-full md:h-auto w-72 md:w-64 bg-slate-50 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="p-3 flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 md:hidden">
          <Logo size={32} />
          <span className="font-bold text-primary-700 dark:text-primary-300">MathSetu</span>
        </div>

        <div className="p-3">
          <button
            onClick={onNewChat}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium py-2.5 transition-colors"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
            Naya Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
          <p className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wide">
            History
          </p>
          {chats.length === 0 && (
            <p className="px-3 py-4 text-sm text-slate-400">
              Abhi koi chat history nahi hai. Naya chat shuru karein!
            </p>
          )}
          {chats.map((chat) => (
            <div
              key={chat.id}
              className={`group flex items-center gap-2 rounded-lg px-3 py-2 cursor-pointer text-sm transition-colors ${
                chat.id === activeChatId
                  ? "bg-primary-100 dark:bg-primary-900/40 text-primary-800 dark:text-primary-200"
                  : "hover:bg-slate-200/70 dark:hover:bg-slate-700/70 text-slate-700 dark:text-slate-300"
              }`}
              onClick={() => onSelectChat(chat.id)}
            >
              <span className="flex-1 truncate">
                {chat.title || "Naya Chat"}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary-200/70 dark:bg-primary-800/60 text-primary-800 dark:text-primary-200 shrink-0">
                Class {chat.classLevel}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteChat(chat.id);
                }}
                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 shrink-0"
                aria-label="Delete chat"
                title="Delete chat"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2m2 0v14a1 1 0 01-1 1H6a1 1 0 01-1-1V6h14z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-400 text-center">
          MathSetu &copy; {new Date().getFullYear()} — Padhna Aasaan
        </div>
      </aside>
    </>
  );
}
