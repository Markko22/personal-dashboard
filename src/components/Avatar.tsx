"use client";

import { useState } from "react";

type Props = {
  size?: number;
};

/** Square "player" avatar with a lime frame; falls back to initials. */
export default function Avatar({ size = 72 }: Props) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size };

  if (failed) {
    return (
      <div
        style={style}
        className="flex shrink-0 items-center justify-center border-2 border-[var(--accent)] bg-[var(--background)] text-2xl font-bold text-[var(--accent)]"
      >
        MP
      </div>
    );
  }

  return (
    <img
      src="/avatar.jpg"
      alt="Marco Pontello"
      style={style}
      className="shrink-0 border-2 border-[var(--accent)] object-cover"
      onError={() => setFailed(true)}
    />
  );
}
