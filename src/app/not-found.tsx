import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16">
      <h1 className="text-[34px] font-bold leading-tight">Pagina non trovata</h1>
      <p className="mb-6 mt-1.5 text-[var(--muted-foreground)]">Il progetto non esiste oppure è privato.</p>
      <Link href="/progetti" className="inline-flex min-h-[44px] items-center bg-[var(--accent)] px-5 font-bold text-[#0b0c17]">
        Tutti i progetti
      </Link>
    </div>
  );
}
