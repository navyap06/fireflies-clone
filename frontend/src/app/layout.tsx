import type { Metadata } from "next";
import { ThemeProvider } from "@/components/ui/ThemeContext";
import { ToastProvider } from "@/components/ui/ToastContext";
import { AuthProvider } from "@/components/ui/AuthContext";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fireflies.ai Clone — Meeting Notes & Transcription Platform",
  description:
    "AI meeting assistant workspace with interactive transcripts, speaker analytics, summaries, and AskFred.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <AppShell>{children}</AppShell>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
