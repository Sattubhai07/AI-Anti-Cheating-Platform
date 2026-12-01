import React from "react";
import { Link } from "react-router-dom";
import { cn } from "../../lib/utils";

const base =
  "relative inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold no-underline transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0";

// variant="primary" -> shimmering teal pill, "ghost" -> glass outline pill
export default function ShimmerButton({ to, href, variant = "primary", className, children, ...rest }) {
  const styles =
    variant === "primary"
      ? "text-ink-950 shadow-glow bg-[linear-gradient(110deg,#0df2c2,45%,#b6fff0,55%,#0df2c2)] bg-[length:250%_100%] animate-shimmer"
      : "text-slate-100 border border-white/15 bg-white/5 backdrop-blur-md hover:bg-white/10 hover:border-white/30";

  const cls = cn(base, styles, className);

  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  return <a href={href} className={cls} {...rest}>{children}</a>;
}