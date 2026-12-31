"use client";

import { useEffect, useState, useTransition } from "react";
import { setVisibility } from "@/app/actions";

type Props = { projectId: string; projectName: string; isPublic: boolean };

/** Shown to the admin only. The server action checks the session again. */
export default function VisibilityToggle({ projectId, projectName, isPublic }: Props) {
  const [checked, setChecked] = useState(isPublic);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => setChecked(isPublic), [isPublic]);

  function toggle() {
    const next = !checked;
    setChecked(next);
    setFailed(false);
    startTransition(async () => {
      const result = await setVisibility(projectId, next).catch(() => ({ ok: false }));
      if (!result.ok) {
        setChecked(!next);
        setFailed(true);
      }
    });
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={`${projectName}: visibile a tutti`}
      disabled={pending}
      onClick={toggle}
      className="flex min-h-[44px] items-center gap-2.5 text-sm disabled:opacity-60"
    >
      <span
        className={`flex h-6 w-11 items-center border-2 p-0.5 transition-colors ${
          checked ? "border-[var(--accent)]" : "border-[#4a4f86]"
        }`}
        aria-hidden
      >
        <span
          className={`h-4 w-4 transition-transform ${
            checked ? "translate-x-5 bg-[var(--accent)]" : "bg-[var(--muted)]"
          }`}
        />
      </span>
      {checked ? "Pubblico" : "Privato"}
      {failed && <span role="alert" className="text-[#ff9a7a]">Non salvato, riprova</span>}
    </button>
  );
}
