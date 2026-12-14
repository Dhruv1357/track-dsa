import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Track DSA — Build your solving streak",
  description: "A calmer way to track your LeetCode and GeeksforGeeks practice.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
