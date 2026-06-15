"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";

const CLASSES = ["6", "7", "8", "9", "10", "11", "12"];

export default function Header({
  classLevel,
  onClassChange,
  theme,
  onToggleTheme,
  onToggleSidebar,
  hideClassSelector,
  hideSidebarToggle,
}) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 backdrop-blur px-3 sm:px-5 py-2.5">
      <div className="flex items-center gap-3 min-w-0">
        {/* Sidebar toggle (mobile) */}
        {!hideSidebarToggle && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle history"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" />
            </svg>
          </button>
        )}

        <Link href="/" className="flex items-center gap-3 min-w-0">
          <Logo size={40} />
          <div className="min-w-0">
            <h1 className="font-bold text-lg sm:text-xl text-primary-700 dark:text-primary-300 truncate">
              MathSetu
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 -mt-0.5 truncate">
              Apna AI Maths Guru
            </p>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Class Selector */}
        {!hideClassSelector && (
          <select
            value={classLevel}
            onChange={(e) => onClassChange(e.target.value)}
            className="text-sm sm:text-base rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-2 sm:px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
            aria-label="Select class"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
        )}

        {/* Theme toggle */}
        <button
          onClick={onToggleTheme}
          className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Toggle dark mode"
          title="Toggle dark/light mode"
        >
          {theme === "dark" ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" />
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>

        {/* User menu */}
        {user ? (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 px-2 sm:px-3 py-1.5 transition-colors"
            >
              <span className="w-6 h-6 rounded-full bg-primary-600 text-white text-xs font-bold flex items-center justify-center">
                {user.name?.[0]?.toUpperCase() || "U"}
              </span>
              <span
                className={`hidden sm:inline text-xs font-semibold px-1.5 py-0.5 rounded-full ${
                  user.isPro
                    ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                    : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
                }`}
              >
                {user.isPro ? "PRO" : "FREE"}
              </span>
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg z-20 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{user.email}</p>
                  </div>

                  {!user.isPro && (
                    <div className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-700">
                      Aaj ke sawaal: {user.usage?.count ?? 0} / {process.env.NEXT_PUBLIC_FREE_LIMIT || 10}
                    </div>
                  )}

                  <Link
                    href="/pricing"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 text-primary-700 dark:text-primary-300 font-medium"
                  >
                    {user.isPro ? "⭐ Pro Plan Details" : "🚀 Upgrade to Pro — ₹99/month"}
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 text-red-600 dark:text-red-400"
                  >
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <Link
            href="/login"
            className="text-sm font-medium px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
          >
            Login
          </Link>
        )}
      </div>
    </header>
  );
}
