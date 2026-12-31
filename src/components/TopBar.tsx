"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions";
import ContactLinks from "./ContactLinks";

export default function TopBar({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const links = [
    { href: "/", label: "Home", active: pathname === "/" },
    { href: "/progetti", label: "Tutti i progetti", active: pathname.startsWith("/progetti") && !pathname.endsWith("/modifica") },
    ...(isAdmin
      ? [
          { href: "/revisione", label: "Revisione", active: pathname === "/revisione" || pathname.endsWith("/modifica") },
          { href: "/archivio", label: "Archivio", active: pathname === "/archivio" },
        ]
      : []),
  ];
  const quiet =
    "flex min-h-[44px] items-center whitespace-nowrap px-3 text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]";

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center gap-x-3 border-b border-[var(--border)] bg-[var(--background)] px-4 py-2 md:flex-nowrap md:gap-x-7 md:px-10">
      <Link href="/" className="flex min-h-[48px] flex-1 items-center gap-2.5 whitespace-nowrap font-bold md:flex-none md:gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/avatar-small.jpg" alt="" className="h-11 w-11 border-2 border-[var(--accent)] object-cover" />
        Marco Pontello
      </Link>
      <nav aria-label="Menu" className="order-3 flex w-full items-center gap-1 overflow-x-auto md:order-none md:w-auto md:flex-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={link.active ? "page" : undefined}
            className={`flex min-h-[44px] items-center whitespace-nowrap px-3.5 ${
              link.active ? "bg-[var(--accent)] font-bold text-[#0b0c17]" : "hover:bg-[var(--card)]"
            }`}
          >
            {link.label}
          </Link>
        ))}
        <span className="flex-1" />
        {isAdmin ? (
          <form action={logout}>
            <button type="submit" className={quiet}>Esci</button>
          </form>
        ) : (
          <Link href="/accedi" className={quiet}>Accedi</Link>
        )}
      </nav>
      <ContactLinks compact />
    </header>
  );
}
