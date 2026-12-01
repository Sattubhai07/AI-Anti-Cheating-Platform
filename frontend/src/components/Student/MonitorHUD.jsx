import React, { forwardRef } from "react";
import {
  ShieldCheck,
  Radar,
  Mic,
  MicOff,
  Users,
  ScanEye,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  Smartphone,
} from "lucide-react";
import s from "./MonitorHUD.module.css";

const BAR_COUNT = 16;

/**
 * MonitorHUD — premium proctoring console panel.
 * Presentation only: all detection state is owned by FaceDetection.
 */
const MonitorHUD = forwardRef(
  (
    {
      status = "Initializing...",
      ready = false,
      objReady = false,
      faceCount = 0,
      speechLevel = 0,
      speaking = false,
      objects = [],
      source = "Laptop cam",
    },
    videoRef,
  ) => {
    const lower = String(status).toLowerCase();
    const tone = !ready
      ? "idle"
      : lower.includes("unavailable") ||
          lower.includes("permission") ||
          lower.includes("disconnected") ||
          objects.length > 0 ||
          faceCount > 1
        ? "crit"
        : lower.includes("no face") ||
            lower.includes("look at") ||
            lower.includes("unclear") ||
            lower.includes("detected")
          ? "warn"
          : "ok";

    const StatusIcon = !ready
      ? Loader2
      : tone === "crit"
        ? XCircle
        : tone === "warn"
          ? AlertTriangle
          : CheckCircle2;

    const level = Math.max(0, Math.min(1, speechLevel));
    const active = Math.round(level * BAR_COUNT);

    return (
      <div className={s.hud} data-threat={objects.length > 0 || faceCount > 1}>
        <div className={s.head}>
          <span className={s.brand}>
            <ShieldCheck size={13} />
            Sentinel Proctor
          </span>
          <span className={s.live} data-off={!ready}>
            <i />
            {ready ? "Live" : "Init"}
          </span>
        </div>

        <div className={s.camBox}>
          <video ref={videoRef} className={s.video} muted playsInline />
          <div className={s.grid} />
          {ready && <div className={s.scanline} />}
          <span className={`${s.corner} ${s.tl}`} />
          <span className={`${s.corner} ${s.tr}`} />
          <span className={`${s.corner} ${s.bl}`} />
          <span className={`${s.corner} ${s.br}`} />

          <span className={s.tag}>
            <Radar size={10} />
            {source}
          </span>

          {objects.length > 0 && (
            <div className={s.objects}>
              {objects.slice(0, 3).map((o) => (
                <span key={o.type + o.label} className={s.objChip}>
                  <Smartphone size={10} />
                  {o.label} {o.confidence}%
                </span>
              ))}
            </div>
          )}

          <div className={s.statusBar} data-tone={tone}>
            <StatusIcon size={12} className={!ready ? s.spin : undefined} />
            <span>{status}</span>
          </div>
        </div>

        <div className={s.meters}>
          <div className={s.meter}>
            <div className={s.meterHead}>
              <span>{speaking ? "Voice" : "Audio"}</span>
              <b>{Math.round(level * 100)}%</b>
            </div>
            <div className={s.bars}>
              {Array.from({ length: BAR_COUNT }).map((_, i) => (
                <span
                  key={i}
                  className={s.bar}
                  data-on={i < active}
                  data-hot={speaking && i < active && i > BAR_COUNT * 0.6}
                  style={{ height: `${28 + (i < active ? 20 + (i / BAR_COUNT) * 52 : 0)}%` }}
                />
              ))}
            </div>
          </div>

          <div className={s.meter}>
            <div className={s.meterHead}>
              <span>Scan</span>
              <b>{objReady ? "Armed" : "Loading"}</b>
            </div>
            <div className={s.stats} style={{ marginTop: 2 }}>
              <span className={s.stat} data-tone={faceCount === 1 ? "ok" : faceCount > 1 ? "crit" : "warn"}>
                <Users size={11} />
                <b>{faceCount}</b>
              </span>
              <span className={s.stat} data-tone={objects.length ? "crit" : objReady ? "ok" : undefined}>
                <ScanEye size={11} />
                <b>{objects.length}</b>
              </span>
            </div>
          </div>
        </div>

        <div className={s.stats}>
          <span className={s.stat} data-tone={ready ? "ok" : "warn"}>
            {speaking ? <Mic size={11} /> : <MicOff size={11} />}
            {speaking ? "Speaking" : "Quiet"}
          </span>
          <span className={s.stat} data-tone={objReady ? "ok" : undefined}>
            <Radar size={11} />
            {objReady ? "AI Ready" : "Warming"}
          </span>
        </div>
      </div>
    );
  },
);

MonitorHUD.displayName = "MonitorHUD";
export default MonitorHUD;
