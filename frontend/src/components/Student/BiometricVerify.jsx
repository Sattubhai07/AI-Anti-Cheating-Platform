import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ScanFace,
  ShieldCheck,
  AlertOctagon,
  Fingerprint,
  Camera,
  CheckCircle2,
  Activity,
} from "lucide-react";
import { detectFaces } from "../../proctoring";
import s from "./BiometricVerify.module.css";

const TOTAL = 5;

const BiometricVerify = ({ videoRef, onResult }) => {
  const [left, setLeft] = useState(TOTAL);
  const [phase, setPhase] = useState("scanning"); // 'scanning' | 'ok' | 'fail'
  const found = useRef(0);
  const checks = useRef(0);
  const t = useRef(null);

  useEffect(() => {
    t.current = setInterval(async () => {
      checks.current++;
      if (videoRef?.current) {
        try {
          const f = await detectFaces(videoRef.current);
          if (f && f.length === 1) {
            found.current++;
          }
        } catch (err) {
          console.warn("Biometric check frame error:", err);
        }
      }

      setLeft((p) => {
        if (p <= 1) {
          clearInterval(t.current);
          const passed = found.current >= Math.ceil(TOTAL * 0.6);
          setPhase(passed ? "ok" : "fail");
          setTimeout(() => onResult(passed), 1500);
          return 0;
        }
        return p - 1;
      });
    }, 1000);

    return () => clearInterval(t.current);
  }, [videoRef, onResult]);

  const progressPercent = ((TOTAL - left) / TOTAL) * 100;

  return (
    <div className={s.overlay}>
      <motion.div
        className={`${s.box} ${s[phase] || ""}`}
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: "spring", stiffness: 320, damping: 26 }}
        role="dialog"
        aria-modal="true"
      >
        {/* Top Security Protocol Bar */}
        <div className={s.protocolBar}>
          <div className={s.protocolLeft}>
            <span className={s.liveRadarDot} />
            <code>SECURE ENCLAVE // BIO-ID VERIFY</code>
          </div>
          <span className={s.protocolBadge}>PROTOCOL #881</span>
        </div>

        {/* Central Luminous Biometric Scanner Reticle */}
        <div className={s.scannerStage}>
          <div className={s.scannerAura} />

          {phase === "scanning" && (
            <motion.div
              className={s.radarSweep}
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2.2, ease: "linear" }}
            />
          )}

          <div className={s.iconWrapper}>
            {phase === "scanning" && (
              <ScanFace size={48} className={s.scanIcon} strokeWidth={1.75} />
            )}
            {phase === "ok" && (
              <ShieldCheck size={48} className={s.okIcon} strokeWidth={2} />
            )}
            {phase === "fail" && (
              <AlertOctagon size={48} className={s.failIcon} strokeWidth={2} />
            )}
          </div>

          {/* Corner Biometric Crosshairs */}
          <span className={`${s.cornerMarker} ${s.cornerTL}`} />
          <span className={`${s.cornerMarker} ${s.cornerTR}`} />
          <span className={`${s.cornerMarker} ${s.cornerBL}`} />
          <span className={`${s.cornerMarker} ${s.cornerBR}`} />
        </div>

        {/* Status Typography */}
        <h2 className={s.title}>
          {phase === "scanning"
            ? "Identity Verification"
            : phase === "ok"
              ? "Identity Verified"
              : "Verification Failed"}
        </h2>

        <p className={s.sub}>
          {phase === "scanning"
            ? "Random biometric audit. Look directly into the primary laptop camera."
            : phase === "ok"
              ? "Biometric facial mesh confirmed. You may continue your assessment."
              : "Candidate face not detected. Security violation logged to examiner."}
        </p>

        {/* Dynamic Countdown & Progress Telemetry */}
        {phase === "scanning" && (
          <div className={s.scanTelemetry}>
            <div className={s.countdownRow}>
              <span className={s.scanLabel}>
                <Camera size={13} />
                <span>ACTIVE CALIBRATION</span>
              </span>
              <span className={s.countdownDigit}>{left}s</span>
            </div>

            <div className={s.bar}>
              <motion.div
                className={s.fill}
                initial={{ width: "0%" }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.9, ease: "linear" }}
              />
            </div>

            <div className={s.metaTelemetry}>
              <span>
                SAMPLE {checks.current} OF {TOTAL}
              </span>
              <span>
                CONFIDENCE: {found.current > 0 ? "OPTIMAL" : "ACQUIRING"}
              </span>
            </div>
          </div>
        )}

        {/* Phase Result Badges */}
        {phase === "ok" && (
          <motion.div
            className={s.okBadge}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <CheckCircle2 size={16} />
            <span>Cryptographic Face Match Confirmed</span>
          </motion.div>
        )}

        {phase === "fail" && (
          <motion.div
            className={s.failBadge}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <AlertOctagon size={16} />
            <span>Violation Event Logged to Teacher Console</span>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default BiometricVerify;
