import React, { useRef } from "react";
import { cn } from "../../lib/utils";

// Card whose border + surface glow follows the cursor (Magic UI "magic card" idea).
export default function GlowCard({ children, className, glow = "rgba(13,242,194,0.18)" }) {
  const ref = useRef(null);

  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className={cn(
        "group relative overflow-hidden rounded-3xl border border-white/10 bg-ink-800/70 p-6 backdrop-blur-xl transition-colors duration-300 hover:border-white/20",
        className
      )}
      style={{ "--mx": "50%", "--my": "50%" }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `radial-gradient(420px circle at var(--mx) var(--my), ${glow}, transparent 60%)` }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}