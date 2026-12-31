"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="py-16">
      <h1 className="text-[34px] font-bold leading-tight">I progetti non si caricano</h1>
      <p className="mb-6 mt-1.5 text-[var(--muted-foreground)]">
        Il database non risponde o non è ancora aggiornato.
      </p>
      <button type="button" onClick={reset} className="min-h-[44px] bg-[var(--accent)] px-5 font-bold text-[#0b0c17]">
        Riprova
      </button>
    </div>
  );
}
