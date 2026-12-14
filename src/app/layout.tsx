import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "trackdsa — Build your daily solving streak",
  description: "Track your LeetCode and GeeksforGeeks practice in a full-screen multi-theme workspace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
