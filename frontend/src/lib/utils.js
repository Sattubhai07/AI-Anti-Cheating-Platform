import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Merge Tailwind classes safely (later classes win over conflicting earlier ones).
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}