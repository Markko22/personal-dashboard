"use client";

import { useFormState, useFormStatus } from "react-dom";
import { login } from "@/app/actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-[44px] w-full bg-[var(--accent)] font-bold text-[#0b0c17] disabled:opacity-60"
    >
      {pending ? "Accesso in corso" : "Accedi"}
    </button>
  );
}

export default function LoginForm() {
  const [state, action] = useFormState(login, { error: null });
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm">Password</span>
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          className="min-h-[44px] w-full border border-[#343a66] bg-[var(--card)] px-3"
        />
      </label>
      {state.error && <p role="alert" className="text-[#ff9a7a]">{state.error}</p>}
      <Submit />
    </form>
  );
}
