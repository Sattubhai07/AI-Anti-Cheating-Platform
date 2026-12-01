import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  HelpCircle,
  Info,
  X,
} from "lucide-react";

import s from "./PremiumModal.module.css";

const icons = {
  success: <CheckCircle2 size={36} strokeWidth={2.2} />,
  error: <AlertOctagon size={36} strokeWidth={2.2} />,
  warning: <AlertTriangle size={36} strokeWidth={2.2} />,
  confirm: <HelpCircle size={36} strokeWidth={2.2} />,
  info: <Info size={36} strokeWidth={2.2} />,
};

export default function PremiumModal({
  open,
  type = "info",
  title,
  message,
  confirmText = "Continue",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        className={s.overlay}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
        <motion.div
          className={`${s.modal} ${s[type] || ""}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="premium-modal-title"
          initial={{
            opacity: 0,
            scale: 0.92,
            y: 18,
          }}
          animate={{
            opacity: 1,
            scale: 1,
            y: 0,
          }}
          exit={{
            opacity: 0,
            scale: 0.94,
            y: 16,
          }}
          transition={{
            type: "spring",
            damping: 24,
            stiffness: 300,
          }}
        >
          {/* Top Close Button */}
          <button
            type="button"
            className={s.close}
            onClick={onCancel}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>

          {/* Luminous Themed Icon Dock */}
          <div className={s.icon} aria-hidden="true">
            {icons[type] || icons.info}
          </div>

          {/* Title & Body */}
          <h2 id="premium-modal-title">{title}</h2>
          <p>{message}</p>

          {/* Action Dock */}
          <div className={s.actions}>
            {/* Show cancel button on confirm & warning/error confirmation prompts */}
            {(type === "confirm" || cancelText) && (
              <button type="button" className={s.cancelBtn} onClick={onCancel}>
                {cancelText}
              </button>
            )}

            <button type="button" className={s.confirmBtn} onClick={onConfirm}>
              {confirmText}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
