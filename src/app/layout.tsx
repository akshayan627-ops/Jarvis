import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JarvisOS — Your AI Business Assistant",
  description: "AI-powered lead generation, content creation, and business automation",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0a0a1a] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
