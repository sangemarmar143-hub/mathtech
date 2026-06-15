import "./globals.css";
import { AuthProvider } from "../context/AuthContext";

export const metadata = {
  title: "MathSetu | AI Maths Tutor (Class 6-12 NCERT)",
  description:
    "MathSetu - Apna AI Maths Guru. Class 6 se 12 tak NCERT syllabus ke hisaab se step-by-step solutions, Hindi aur English dono me.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* Theme script: applies saved theme before paint to avoid flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('mathsetu-theme');
                  if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
