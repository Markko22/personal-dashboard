import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { isAdmin, isLoginConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Accedi, Marco Pontello", robots: { index: false } };

export default function LoginPage() {
  if (isAdmin()) redirect("/");
  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="text-[34px] font-bold leading-tight">Accedi</h1>
      <p className="mb-6 mt-1.5 text-[var(--muted-foreground)]">
        Serve solo a Marco, per vedere e gestire i progetti privati.
      </p>
      {isLoginConfigured() ? (
        <LoginForm />
      ) : (
        <p>Manca la password: aggiungi ADMIN_PASSWORD nelle variabili d&apos;ambiente di Vercel e rifai il deploy.</p>
      )}
    </div>
  );
}
