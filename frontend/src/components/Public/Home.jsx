import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  GraduationCap,
  ScanFace,
  Laptop,
  Smartphone,
  Mic,
  Pause,
  Users,
  Sparkles,
  ShieldCheck,
  Activity,
  Cpu,
  RefreshCw,
  Zap,
  Lock,
  Layers,
  FileCheck,
  AlertTriangle,
} from "lucide-react";
import Scrollytelling3D from "./Scrollytelling3D";

/* ───────── Visual Bible Palette Constants ───────── */
const PALETTE = {
  bgIvory: "#F7F5EF",
  bgWhite: "#FFFFFF",
  stoneGreige: "#E8E7E1",
  paleOak: "#C7A77E",
  mutedSlateBlue: "#7896A8",
  mutedSage: "#9EADA0",
  charcoal: "#252A2D",
  charcoalMuted: "#6B7280",
};

const cx = (...a) => a.filter(Boolean).join(" ");
const displayFont = { fontFamily: '"Space Grotesk", "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif' };
const monoFont = { fontFamily: '"JetBrains Mono", ui-monospace, monospace' };

/* ───────── Telemetry Marquee ───────── */
const SIGNALS = [
  "BlazeFace Landmark Tracking",
  "Secondary Phone Desk View",
  "COCO-SSD Object Recognition",
  "Web Audio API Spectral Analysis",
  "Full-Screen Focus Lock",
  "Dynamic Trust Metric (100% Base)",
  "Zero-Lag Socket.IO Telemetry",
  "Zero-Penalty Device Pause",
  "Verifiable Snapshot Proofs",
];

function TelemetryMarquee() {
  const items = [...SIGNALS, ...SIGNALS];
  return (
    <div className="relative overflow-hidden border-y border-[#E8E7E1] bg-white py-4">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-white to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-white to-transparent" />
      <motion.div
        className="flex w-max gap-4"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 32, repeat: Infinity, ease: "linear" }}
      >
        {items.map((text, idx) => (
          <span
            key={idx}
            className="flex items-center gap-2 whitespace-nowrap rounded-full border border-[#E8E7E1] bg-[#F7F5EF] px-4 py-1.5 text-xs font-semibold text-[#252A2D]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#9EADA0]" />
            {text}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ───────── Workflow Fidelity Grid (From PDF Spec Section 7) ───────── */
function WorkflowChecklist() {
  const steps = [
    {
      num: "01",
      title: "Pre-Exam & Device Preflight",
      desc: "Camera and microphone access confirmed locally before starting. Start action remains locked until hardware is verified live.",
      icon: Laptop,
    },
    {
      num: "02",
      title: "QR Mobile Side-Angle Pairing",
      desc: "One-time QR token connects the student's mobile rear camera. Creates a 45° diagonal desk perimeter without installing native apps.",
      icon: Smartphone,
    },
    {
      num: "03",
      title: "Client-Side TensorFlow Execution",
      desc: "All AI inferences (BlazeFace, COCO-SSD) run client-side in the browser. Raw video is never saved to external clouds, safeguarding privacy.",
      icon: Cpu,
    },
    {
      num: "04",
      title: "Protective Device Pause",
      desc: "If a camera or mic drops, the exam countdown pauses and answers lock safely. Tech failures are never recorded as violations.",
      icon: Pause,
    },
    {
      num: "05",
      title: "Stateful Attempt Recovery",
      desc: "Page reloads reconstruct elapsed time, preserved selections, and mobile pairing smoothly without generating phantom flags.",
      icon: RefreshCw,
    },
    {
      num: "06",
      title: "Real-Time Educator Cockpit",
      desc: "Teachers monitor live candidate tiles, dual camera feeds, and a continuous trust score with timestamped snapshot evidence.",
      icon: Users,
    },
  ];

  return (
    <section className="bg-[#F7F5EF] px-6 py-24 md:py-32">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-3xl text-center">
          <span
            style={monoFont}
            className="rounded-full bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#7896A8] shadow-sm ring-1 ring-black/5"
          >
            Workflow Architecture
          </span>
          <h2
            style={displayFont}
            className="mt-4 text-3xl font-extrabold tracking-tight text-[#252A2D] md:text-5xl"
          >
            Built to Match the Functional Workflow Spec.
          </h2>
          <p className="mt-3 text-base text-[#6B7280] md:text-lg">
            Every layer follows the verified engineering protocol from preflight
            attestation to verifiable final report delivery.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.num}
                className="group relative rounded-3xl border border-[#E8E7E1] bg-white p-7 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F5EF] text-[#7896A8] transition-colors group-hover:bg-[#7896A8] group-hover:text-white">
                    <Icon size={22} />
                  </div>
                  <span
                    style={monoFont}
                    className="text-xs font-bold tracking-widest text-[#9EADA0]"
                  >
                    STEP {s.num}
                  </span>
                </div>
                <h3
                  style={displayFont}
                  className="mt-6 text-xl font-bold tracking-tight text-[#252A2D]"
                >
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                  {s.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ───────── Split Audience View (Teachers & Students) ───────── */
function AudienceSection() {
  const teacherPoints = [
    "AI Question Generator via Gemini from topic or uploaded documents",
    "Real-time student cockpit with dual-camera low-bandwidth streams",
    "Continuous trust metric (100% baseline) with configurable limits",
    "Comprehensive audit report with timestamped snapshots and event logs",
  ];

  const studentPoints = [
    "Zero-friction QR mobile camera pairing with zero app installations",
    "Calm, light-themed examination screen with clear countdown clock",
    "Automatic exam pause on technical device drops without penalty",
    "Resilient reload recovery that never discards answered questions",
  ];

  return (
    <section className="bg-white px-6 py-24 md:py-32">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 text-center">
          <span
            style={monoFont}
            className="rounded-full bg-[#F7F5EF] px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#7896A8] ring-1 ring-black/5"
          >
            Role Experience
          </span>
          <h2
            style={displayFont}
            className="mt-4 text-3xl font-extrabold tracking-tight text-[#252A2D] md:text-5xl"
          >
            Designed for Both Sides of the Desk.
          </h2>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Teacher Card */}
          <div className="rounded-[2rem] border border-[#E8E7E1] bg-[#FAFAF8] p-8 md:p-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7896A8] text-white">
              <GraduationCap size={24} />
            </div>
            <span
              style={monoFont}
              className="mt-5 inline-block text-[11px] font-bold uppercase tracking-widest text-[#7896A8]"
            >
              For Educators & Institutions
            </span>
            <h3
              style={displayFont}
              className="mt-2 text-2xl font-bold text-[#252A2D] md:text-3xl"
            >
              Run fair exams with complete visibility.
            </h3>
            <ul className="mt-6 space-y-3.5">
              {teacherPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-[#6B7280]">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#7896A8]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#7896A8] px-6 py-3 text-sm font-semibold text-white no-underline transition-all hover:bg-[#5A7D94]"
            >
              Create Educator Workspace <ArrowRight size={15} />
            </Link>
          </div>

          {/* Student Card */}
          <div className="rounded-[2rem] border border-[#E8E7E1] bg-[#F7F5EF] p-8 md:p-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#252A2D] text-white">
              <ScanFace size={24} />
            </div>
            <span
              style={monoFont}
              className="mt-5 inline-block text-[11px] font-bold uppercase tracking-widest text-[#9EADA0]"
            >
              For Students & Candidates
            </span>
            <h3
              style={displayFont}
              className="mt-2 text-2xl font-bold text-[#252A2D] md:text-3xl"
            >
              Sit examinations calmly and fairly.
            </h3>
            <ul className="mt-6 space-y-3.5">
              {studentPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-[#6B7280]">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#9EADA0]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#252A2D] px-6 py-3 text-sm font-semibold text-white no-underline transition-all hover:bg-[#1E293B]"
            >
              Join as a Candidate <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────── Light-Theme Footer & CTA (PDF Section 9) ───────── */
function FinalRevealSection() {
  return (
    <footer className="relative overflow-hidden border-t border-[#E8E7E1] bg-[#F7F5EF] px-6 py-20 text-[#252A2D] md:py-32">
      <div className="mx-auto max-w-4xl text-center">
        <span
          style={monoFont}
          className="rounded-full bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#7896A8] shadow-sm ring-1 ring-black/5"
        >
          Institutional Trust
        </span>

        <h2
          style={displayFont}
          className="mt-6 text-3xl font-extrabold tracking-tight text-[#252A2D] md:text-6xl"
        >
          Fairer Exams Start With Better Visibility.
        </h2>

        <p className="mt-3 text-lg font-medium text-[#7896A8] md:text-2xl">
          Beyond Monitoring. Building Trust.
        </p>

        <p className="mx-auto mt-4 max-w-xl text-base text-[#6B7280]">
          Transition away from intrusive, opaque surveillance to transparent,
          dual-angle examination verification in daylight.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-full bg-[#252A2D] px-8 py-3.5 text-sm font-semibold text-white no-underline shadow-md transition-all hover:bg-[#1E293B]"
          >
            Explore the Platform <ArrowRight size={16} />
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-full border border-[#E8E7E1] bg-white px-8 py-3.5 text-sm font-semibold text-[#252A2D] no-underline shadow-sm transition-all hover:bg-[#FAFAF8]"
          >
            Sign in to Existing Session
          </Link>
        </div>
      </div>

      {/* Footer Bottom Links */}
      <div className="mx-auto mt-20 flex max-w-6xl flex-col items-center justify-between gap-4 border-t border-[#E8E7E1] pt-8 text-xs text-[#6B7280] md:flex-row">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-[#7896A8]" />
          <span className="font-bold text-[#252A2D]">Verity Proctoring</span>
          <span>· Enterprise Examination Architecture</span>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/about" className="text-[#6B7280] no-underline hover:text-[#252A2D]">
            Privacy & Ethics
          </Link>
          <Link to="/support" className="text-[#6B7280] no-underline hover:text-[#252A2D]">
            System Requirements
          </Link>
          <Link to="/contact" className="text-[#6B7280] no-underline hover:text-[#252A2D]">
            Documentation
          </Link>
        </div>
        <div>© {new Date().getFullYear()} Verity Platform. All rights reserved.</div>
      </div>
    </footer>
  );
}

/* ───────── Main Landing Page ───────── */
export default function Home() {
  // Load Google Fonts for clean typography
  useEffect(() => {
    const fontId = "verity-editorial-fonts";
    if (!document.getElementById(fontId)) {
      const link = document.createElement("link");
      link.id = fontId;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  return (
    <main className="w-full bg-[#F7F5EF] text-[#252A2D] antialiased">
      {/* 3D Cinematic Scroll Storyboard Centerpiece */}
      <Scrollytelling3D />

      {/* Continuous Signal Telemetry Strip */}
      <TelemetryMarquee />

      {/* Engineering Workflow Fidelity Specs */}
      <WorkflowChecklist />

      {/* Educator vs Candidate Journey */}
      <AudienceSection />

      {/* Final Institutional Reveal & CTA */}
      <FinalRevealSection />
    </main>
  );
}
