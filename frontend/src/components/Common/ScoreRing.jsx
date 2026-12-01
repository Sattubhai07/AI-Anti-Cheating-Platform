import React from "react";

/**
 * ScoreRing — animated SVG integrity ring.
 * Warm architectural palette with crisp tabular mono metrics.
 */
const ScoreRing = ({
  value = 100,
  size = 92,
  stroke = 8,
  label = "Trust",
  color,
}) => {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone =
    color ||
    (v >= 80
      ? "#4F705B"
      : v >= 60
        ? "#C27A2C"
        : v >= 40
          ? "#C25D42"
          : "#943A26");

  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(37, 42, 45, 0.1)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          style={{
            transition:
              "stroke-dashoffset 800ms cubic-bezier(.22,1,.36,1), stroke 400ms ease",
          }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeContent: "center",
          textAlign: "center",
          lineHeight: 1.1,
        }}
      >
        <strong
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: size * 0.25,
            fontWeight: 700,
            color: tone,
            letterSpacing: "-0.03em",
          }}
        >
          {Math.round(v)}
        </strong>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: Math.max(9, size * 0.105),
            textTransform: "uppercase",
            letterSpacing: "0.14em",
            color: "var(--text-soft, #6B7280)",
            marginTop: 2,
            fontWeight: 600,
          }}
        >
          {label}
        </span>
      </div>
    </div>
  );
};

export default ScoreRing;
