import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import TopBar from "@/components/TopBar";
import { isAdmin } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "Marco Pontello, progetti",
  description:
    "Costruisco prodotti digitali partendo da problemi reali. Tutti i miei progetti e le mie idee.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it" className="dark">
      <body
        className="min-h-screen bg-[var(--background)] text-[var(--foreground)] antialiased"
      >
        <TopBar isAdmin={isAdmin()} />
        <main className="mx-auto max-w-[1440px] px-4 pb-20 pt-6 md:px-10 md:pt-9">{children}</main>
      </body>
    </html>
  );
}
