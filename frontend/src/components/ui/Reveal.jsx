import React from "react";
import { motion } from "framer-motion";

// Fades + lifts its children into view when scrolled to.
export default function Reveal({ children, delay = 0, y = 28, className, as = "div", once = true }) {
  const Comp = motion[as] || motion.div;
  return (
    <Comp
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </Comp>
  );
}