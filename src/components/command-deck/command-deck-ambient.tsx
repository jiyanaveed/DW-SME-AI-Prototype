"use client";

export function CommandDeckAmbient() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      <div className="deck-bg-grid absolute inset-0 opacity-[0.85]" />
      <div
        className="absolute inset-0 animate-deck-glow"
        style={{
          background: `radial-gradient(ellipse 90% 60% at 50% -15%, var(--ambient-a), transparent 55%)`,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 70% 45% at 100% 100%, var(--ambient-b), transparent 60%)`,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 50% 40% at 0% 80%, var(--ambient-c), transparent 55%)`,
        }}
      />
    </div>
  );
}
