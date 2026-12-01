import React from "react";
import { cn } from "../../lib/utils";

// Soft drifting colour orbs + a faint masked grid. Purely decorative.
export default function AuroraBackground({ className }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="absolute -top-40 left-[8%] h-[34rem] w-[34rem] rounded-full bg-brand/25 blur-[120px] animate-aurora" />
      <div className="absolute top-10 right-[4%] h-[30rem] w-[30rem] rounded-full bg-accent/25 blur-[130px] animate-aurora-slow" />
      <div className="absolute bottom-[-12rem] left-1/3 h-[28rem] w-[28rem] rounded-full bg-sky-500/15 blur-[130px] animate-aurora" />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, #000 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, #000 30%, transparent 75%)",
        }}
      />
    </div>
  );
}