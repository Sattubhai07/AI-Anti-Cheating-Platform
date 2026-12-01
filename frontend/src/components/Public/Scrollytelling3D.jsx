import React, { useEffect, useRef, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import {
  ShieldCheck,
  Smartphone,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Users,
  Eye,
  ScanFace,
  Volume2,
  Lock,
  ArrowRight,
  Maximize2,
  ChevronRight,
  Cpu,
  Radio,
  FileCheck,
  ChevronDown,
} from "lucide-react";

/* ───────── Color Palette from the Light-Theme Visual Bible ───────── */
const PALETTE = {
  bgIvory: "#F7F5EF",
  bgWhite: "#FFFFFF",
  stoneGreige: "#E8E7E1",
  paleOak: "#C7A77E",
  paleOakDark: "#A8875E",
  mutedSlateBlue: "#7896A8",
  mutedSlateBlueHover: "#5A7D94",
  mutedSage: "#9EADA0",
  mutedSageDark: "#6E8372",
  charcoal: "#252A2D",
  charcoalMuted: "#6B7280",
  charcoalLight: "#9CA3AF",
  borderLight: "rgba(37, 42, 45, 0.08)",
  cardBg: "rgba(255, 255, 255, 0.88)",
  softAmber: "#D97706",
  softAmberLight: "#FEF3C7",
  softAmberBorder: "#FDE68A",
  terracotta: "#C25D42",
};

/* ───────── Story Chapters (Synthesized from 39 Storyboard Shots) ───────── */
const CHAPTERS = [
  {
    id: "welcome",
    num: "00",
    badge: "EXAM INTEGRITY PLATFORM",
    title: "Welcome to a Smarter Way to Take Online Exams.",
    subtitle:
      "A clearer experience for students. Greater visibility for educators. Built for fair, trustworthy examinations in natural daylight.",
    action: "Scroll to see how it works ↓",
    camera: { pos: [-0.9, 2.1, 4.4], target: [0, 0.72, 0], fov: 42 },
    screenState: "welcome",
  },
  {
    id: "dual-setup",
    num: "01",
    badge: "PHYSICAL PRE-EXAM SETUP",
    title: "Open your exam space. Get ready to begin.",
    subtitle:
      "Every examination begins with a calm, simple setup. A modern laptop at center, with an adjustable phone stand positioned to the side.",
    action: "Physical desk clearance confirmed",
    camera: { pos: [-0.35, 1.45, 2.8], target: [0.08, 0.84, 0.15], fov: 38 },
    screenState: "preflight",
  },
  {
    id: "qr-pairing",
    num: "02",
    badge: "INSTANT QR PAIRING",
    title: "One scan connects your second camera.",
    subtitle:
      "A single QR code pairs the student's mobile phone as a secure rear-camera side view. No app store download, no plugins, completely browser-based.",
    action: "WebRTC peer connection verified",
    camera: { pos: [0.65, 1.32, 2.3], target: [0.22, 0.88, 0.1], fov: 36 },
    screenState: "qr",
  },
  {
    id: "active-exam",
    num: "03",
    badge: "DUAL-ANGLE MONITORING",
    title: "The exam begins. Monitoring starts across both views.",
    subtitle:
      "The laptop webcam monitors candidate face presence, while the phone's rear camera captures hands, desk surface, and peripheral environment in real time.",
    action: "Two camera angles active · Trust score 100",
    camera: { pos: [-0.15, 1.22, 2.05], target: [-0.04, 0.86, 0.02], fov: 34 },
    screenState: "exam",
  },
  {
    id: "ai-guardrails",
    num: "04",
    badge: "ON-DEVICE TENSORFLOW CHECKS",
    title: "Watching closely, without being invasive.",
    subtitle:
      "BlazeFace and COCO-SSD run locally in the browser to identify secondary devices, tab switches, and sustained speech without streaming raw video to the cloud.",
    action: "On-device AI analysis · Sub-second latency",
    camera: { pos: [-0.85, 1.36, 2.4], target: [0.12, 0.84, 0], fov: 36 },
    screenState: "ai_guard",
  },
  {
    id: "fair-pause",
    num: "05",
    badge: "BUILT-IN FAIRNESS",
    title: "Fair when tech fails. Restore. Verify. Continue.",
    subtitle:
      "If a camera or microphone drops, the exam instantly pauses the countdown and protects answers. A technical glitch is never treated as cheating.",
    action: "Exam auto-paused · Zero penalty · Instant resume",
    camera: { pos: [0.35, 1.42, 2.6], target: [0.02, 0.87, 0.05], fov: 38 },
    screenState: "paused",
  },
  {
    id: "teacher-cockpit",
    num: "06",
    badge: "LIVE EDUCATOR COCKPIT",
    title: "Every event. Timestamped. Available for review.",
    subtitle:
      "Educators monitor the live session with verifiable audit cards, synchronized dual-feed snapshots, and continuous trust scores instead of opaque black-box flags.",
    action: "Real-time Socket.IO sync · Full event timeline",
    camera: { pos: [1.15, 1.65, 3.3], target: [0.28, 0.94, -0.15], fov: 40 },
    screenState: "teacher",
  },
  {
    id: "ecosystem-reveal",
    num: "07",
    badge: "THE COMPLETE PLATFORM",
    title: "Fairer Exams Start With Better Visibility.",
    subtitle:
      "Beyond monitoring. Building trust between students and educators with transparent, light-themed integrity technology.",
    action: "Explore the platform · Book a live demonstration",
    camera: { pos: [0, 2.35, 4.85], target: [0, 0.76, 0], fov: 43 },
    screenState: "complete",
  },
];

export default function Scrollytelling3D() {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const laptopScreenCanvasRef = useRef(null);
  const phoneScreenCanvasRef = useRef(null);

  // Scroll & Chapter tracking
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isAutoTour, setIsAutoTour] = useState(false);

  // Interactive simulation state
  const [simulatedFlag, setSimulatedFlag] = useState(null); // 'phone' | 'mic_drop' | 'tab_switch' | null
  const [simulatedTrust, setSimulatedTrust] = useState(98);

  const activeChapter = CHAPTERS[activeChapterIndex] || CHAPTERS[0];

  // Ref to hold Three.js state across renders
  const threeRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    laptopScreenMesh: null,
    laptopScreenTexture: null,
    phoneScreenMesh: null,
    phoneScreenTexture: null,
    connectionLines: [],
    dataPackets: [],
    targetCamPos: new THREE.Vector3(),
    currentCamPos: new THREE.Vector3(),
    targetLookAt: new THREE.Vector3(),
    currentLookAt: new THREE.Vector3(),
    targetFov: 42,
    currentFov: 42,
    mouseOffset: { x: 0, y: 0 },
    animFrameId: null,
  });

  /* ───────── 1. DRAW DYNAMIC LAPTOP SCREEN CONTENT ───────── */
  const updateLaptopScreen = (state, flag = null) => {
    const canvas = laptopScreenCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    // Clear background: Warm white UI
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);

    // Top Bar (macOS / Portal Header)
    ctx.fillStyle = "#F7F5EF";
    ctx.fillRect(0, 0, W, 48);
    ctx.fillStyle = "#E8E7E1";
    ctx.fillRect(0, 47, W, 1);

    // Window controls
    ctx.fillStyle = "#EF4444";
    ctx.beginPath();
    ctx.arc(28, 24, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.arc(46, 24, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#10B981";
    ctx.beginPath();
    ctx.arc(64, 24, 6, 0, Math.PI * 2);
    ctx.fill();

    // Portal Title in Header
    ctx.fillStyle = "#252A2D";
    ctx.font = "bold 15px 'Inter', sans-serif";
    ctx.fillText("Verity Exam Portal", 94, 29);

    ctx.fillStyle = "#7896A8";
    ctx.font = "13px 'JetBrains Mono', monospace";
    ctx.fillText("SESSION-8492 // SECURE_ACTIVE", W - 260, 29);

    // Main Content based on State
    if (state === "welcome" || state === "preflight") {
      // Welcome / Preflight Screen
      ctx.fillStyle = "#252A2D";
      ctx.font = "800 28px 'Inter', sans-serif";
      ctx.fillText("CS301: Advanced Data Structures", 48, 100);

      ctx.fillStyle = "#6B7280";
      ctx.font = "15px 'Inter', sans-serif";
      ctx.fillText("Instructor: Prof. S. Vance  •  Duration: 60 Mins  •  Max Marks: 100", 48, 128);

      // Preflight Checklist Card
      ctx.fillStyle = "#FAFAF8";
      ctx.strokeStyle = "#E8E7E1";
      ctx.lineWidth = 1.5;
      ctx.roundRect(48, 155, W - 96, 220, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#252A2D";
      ctx.font = "bold 16px 'Inter', sans-serif";
      ctx.fillText("Device Preflight Attestation", 72, 190);

      // Row 1: Laptop Camera
      ctx.fillStyle = "#10B981";
      ctx.beginPath();
      ctx.arc(82, 230, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#252A2D";
      ctx.font = "600 15px 'Inter', sans-serif";
      ctx.fillText("Primary FaceTime HD Camera", 102, 235);
      ctx.fillStyle = "#6B7280";
      ctx.font = "13px 'Inter', sans-serif";
      ctx.fillText("1080p 30fps • Facial Landmark Ready", W - 340, 235);

      // Row 2: Microphone
      ctx.fillStyle = "#10B981";
      ctx.beginPath();
      ctx.arc(82, 275, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#252A2D";
      ctx.font = "600 15px 'Inter', sans-serif";
      ctx.fillText("Built-in Acoustic Sensor", 102, 280);
      ctx.fillStyle = "#6B7280";
      ctx.font = "13px 'Inter', sans-serif";
      ctx.fillText("Ambient Volume Normal (32dB)", W - 340, 280);

      // Row 3: Mobile Second Camera
      const isConnected = state !== "welcome";
      ctx.fillStyle = isConnected ? "#10B981" : "#D97706";
      ctx.beginPath();
      ctx.arc(82, 320, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#252A2D";
      ctx.font = "600 15px 'Inter', sans-serif";
      ctx.fillText("Mobile Rear Desk Angle", 102, 325);
      ctx.fillStyle = isConnected ? "#10B981" : "#D97706";
      ctx.font = "600 13px 'Inter', sans-serif";
      ctx.fillText(isConnected ? "Connected (Token Verified)" : "Awaiting QR Handshake", W - 340, 325);

      // CTA Button
      ctx.fillStyle = isConnected ? "#7896A8" : "#E8E7E1";
      ctx.roundRect(W - 240, 395, 192, 44, 12);
      ctx.fill();
      ctx.fillStyle = isConnected ? "#FFFFFF" : "#9CA3AF";
      ctx.font = "bold 15px 'Inter', sans-serif";
      ctx.fillText(isConnected ? "Enter Examination →" : "Connect Phone First", W - 220, 422);

    } else if (state === "qr") {
      // QR Pairing Card
      ctx.fillStyle = "#252A2D";
      ctx.font = "800 24px 'Inter', sans-serif";
      ctx.fillText("Pair Your Phone Camera", 48, 95);
      ctx.fillStyle = "#6B7280";
      ctx.font = "14px 'Inter', sans-serif";
      ctx.fillText("Point your phone's default camera at this QR code. No app download needed.", 48, 122);

      // QR Frame
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#E8E7E1";
      ctx.lineWidth = 2;
      ctx.roundRect(W / 2 - 90, 145, 180, 180, 16);
      ctx.fill();
      ctx.stroke();

      // Stylized high-contrast QR matrix simulation
      ctx.fillStyle = "#252A2D";
      // Corner squares
      ctx.fillRect(W / 2 - 75, 160, 40, 40);
      ctx.clearRect(W / 2 - 70, 165, 30, 30);
      ctx.fillRect(W / 2 - 65, 170, 20, 20);

      ctx.fillRect(W / 2 + 35, 160, 40, 40);
      ctx.clearRect(W / 2 + 40, 165, 30, 30);
      ctx.fillRect(W / 2 + 45, 170, 20, 20);

      ctx.fillRect(W / 2 - 75, 270, 40, 40);
      ctx.clearRect(W / 2 - 70, 275, 30, 30);
      ctx.fillRect(W / 2 - 65, 280, 20, 20);

      // Central code blocks
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          if ((r + c) % 2 === 0) {
            ctx.fillRect(W / 2 - 25 + c * 8, 195 + r * 8, 6, 6);
          }
        }
      }

      // Scanning indicator
      ctx.strokeStyle = "#7896A8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 80, 235);
      ctx.lineTo(W / 2 + 80, 235);
      ctx.stroke();

      ctx.fillStyle = "#7896A8";
      ctx.font = "bold 14px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("WAITING FOR REAR CAMERA HANDSHAKE...", W / 2, 360);
      ctx.textAlign = "left";

    } else if (state === "exam" || state === "ai_guard") {
      // Live Exam Screen
      // Header status strip
      ctx.fillStyle = "#F7F5EF";
      ctx.fillRect(48, 64, W - 96, 42);
      ctx.fillStyle = "#252A2D";
      ctx.font = "bold 14px 'Inter', sans-serif";
      ctx.fillText("Question 7 of 20  •  Data Structures", 64, 89);

      ctx.fillStyle = "#7896A8";
      ctx.font = "bold 14px 'JetBrains Mono', monospace";
      ctx.fillText("TIME REMAINING: 43:18", W - 250, 89);

      // Question Text
      ctx.fillStyle = "#252A2D";
      ctx.font = "bold 20px 'Inter', sans-serif";
      ctx.fillText("Which data structure strictly implements Last-In-First-Out (LIFO)?", 48, 142);

      // Options
      const options = ["Queue", "Stack", "Binary Search Tree", "Linked List"];
      options.forEach((opt, idx) => {
        const isSelected = idx === 1;
        ctx.fillStyle = isSelected ? "#F0F5F8" : "#FAFAF8";
        ctx.strokeStyle = isSelected ? "#7896A8" : "#E8E7E1";
        ctx.lineWidth = 1.5;
        ctx.roundRect(48, 170 + idx * 42, W - 96, 34, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isSelected ? "#7896A8" : "#D1D5DB";
        ctx.beginPath();
        ctx.arc(68, 187 + idx * 42, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#252A2D";
        ctx.font = isSelected ? "bold 14px 'Inter', sans-serif" : "500 14px 'Inter', sans-serif";
        ctx.fillText(opt, 86, 192 + idx * 42);
      });

      // Bottom Camera HUD Thumbnail on screen
      ctx.fillStyle = "#1E293B";
      ctx.roundRect(48, 350, 160, 100, 12);
      ctx.fill();

      // Stylized face inside HUD
      ctx.fillStyle = "#E4A97F";
      ctx.beginPath();
      ctx.arc(128, 395, 22, 0, Math.PI * 2);
      ctx.fill();

      // Detection box
      ctx.strokeStyle = flag === "no_face" ? "#EF4444" : "#10B981";
      ctx.lineWidth = 2;
      ctx.strokeRect(102, 368, 52, 54);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "10px 'JetBrains Mono', monospace";
      ctx.fillText("WEBCAM: 1 FACE", 58, 436);

      // Mobile cam PIP thumbnail
      ctx.fillStyle = "#1E293B";
      ctx.roundRect(220, 350, 160, 100, 12);
      ctx.fill();

      ctx.strokeStyle = flag === "phone" ? "#D97706" : "#9EADA0";
      ctx.lineWidth = 2;
      ctx.strokeRect(230, 360, 140, 80);

      ctx.fillStyle = flag === "phone" ? "#F59E0B" : "#9EADA0";
      ctx.font = "bold 10px 'JetBrains Mono', monospace";
      ctx.fillText(flag === "phone" ? "ALERT: PHONE IN FRAME" : "MOBILE: DESK CLEAR", 236, 436);

      // Trust Score Dial right side
      ctx.fillStyle = "#FAFAF8";
      ctx.strokeStyle = "#E8E7E1";
      ctx.roundRect(W - 220, 350, 172, 100, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#6B7280";
      ctx.font = "11px 'JetBrains Mono', monospace";
      ctx.fillText("TRUST SCORE", W - 200, 376);

      ctx.fillStyle = "#10B981";
      ctx.font = "bold 34px 'Inter', sans-serif";
      ctx.fillText("98%", W - 200, 418);

    } else if (state === "paused") {
      // Protective Pause Screen
      ctx.fillStyle = "rgba(247, 245, 239, 0.94)";
      ctx.fillRect(0, 48, W, H - 48);

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#FDE68A";
      ctx.lineWidth = 2;
      ctx.roundRect(W / 2 - 220, 120, 440, 240, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#D97706";
      ctx.beginPath();
      ctx.arc(W / 2, 175, 28, 0, Math.PI * 2);
      ctx.fill();

      // Pause bars
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(W / 2 - 8, 162, 5, 26);
      ctx.fillRect(W / 2 + 3, 162, 5, 26);

      ctx.fillStyle = "#252A2D";
      ctx.font = "bold 22px 'Inter', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Examination Paused — Device Check", W / 2, 230);

      ctx.fillStyle = "#6B7280";
      ctx.font = "14px 'Inter', sans-serif";
      ctx.fillText("Microphone connection paused. Countdown has stopped.", W / 2, 258);
      ctx.fillText("No violation recorded. Re-enabling sensor...", W / 2, 280);

      ctx.fillStyle = "#7896A8";
      ctx.roundRect(W / 2 - 90, 305, 180, 38, 10);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 13px 'Inter', sans-serif";
      ctx.fillText("Re-verify & Resume", W / 2, 328);
      ctx.textAlign = "left";

    } else if (state === "teacher" || state === "complete") {
      // Completed / Teacher View
      ctx.fillStyle = "#FAFAF8";
      ctx.fillRect(0, 48, W, H - 48);

      ctx.fillStyle = "#10B981";
      ctx.beginPath();
      ctx.arc(W / 2, 130, 30, 0, Math.PI * 2);
      ctx.fill();

      // Checkmark
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 12, 130);
      ctx.lineTo(W / 2 - 2, 140);
      ctx.lineTo(W / 2 + 14, 120);
      ctx.stroke();

      ctx.fillStyle = "#252A2D";
      ctx.font = "bold 24px 'Inter', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Examination Successfully Submitted", W / 2, 195);

      ctx.fillStyle = "#6B7280";
      ctx.font = "15px 'Inter', sans-serif";
      ctx.fillText("Final Score: 92/100  •  Calculated Trust Metric: 98.4%", W / 2, 225);
      ctx.fillText("All camera feeds and microphone listeners released safely.", W / 2, 248);

      // Audit summary pills
      ctx.fillStyle = "#E8E7E1";
      ctx.roundRect(W / 2 - 200, 275, 400, 50, 12);
      ctx.fill();

      ctx.fillStyle = "#252A2D";
      ctx.font = "bold 13px 'JetBrains Mono', monospace";
      ctx.fillText("VERIFIABLE AUDIT RECEIPT: 0x9b7f...c42a", W / 2, 305);
      ctx.textAlign = "left";
    }

    if (threeRef.current.laptopScreenTexture) {
      threeRef.current.laptopScreenTexture.needsUpdate = true;
    }
  };

  /* ───────── 2. DRAW DYNAMIC PHONE SCREEN CONTENT ───────── */
  const updatePhoneScreen = (state, flag = null) => {
    const canvas = phoneScreenCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    // Dark sleek camera viewfinder
    ctx.fillStyle = "#0B0F19";
    ctx.fillRect(0, 0, W, H);

    // Header strip
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(0, 0, W, 40);

    ctx.fillStyle = "#10B981";
    ctx.beginPath();
    ctx.arc(24, 20, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 12px 'JetBrains Mono', monospace";
    ctx.fillText("VERITY MOBILE REAR", 38, 24);

    // Viewfinder crosshair brackets
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 1.5;
    const margin = 20;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(margin, margin + 50);
    ctx.lineTo(margin, margin + 30);
    ctx.lineTo(margin + 20, margin + 30);
    ctx.stroke();
    // Top-right
    ctx.beginPath();
    ctx.moveTo(W - margin, margin + 50);
    ctx.lineTo(W - margin, margin + 30);
    ctx.lineTo(W - margin - 20, margin + 30);
    ctx.stroke();
    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(margin, H - margin - 50);
    ctx.lineTo(margin, H - margin - 30);
    ctx.lineTo(margin + 20, H - margin - 30);
    ctx.stroke();
    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(W - margin, H - margin - 50);
    ctx.lineTo(W - margin, H - margin - 30);
    ctx.lineTo(W - margin - 20, H - margin - 30);
    ctx.stroke();

    // Desk Angle Simulation Artwork
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(30, 140, W - 60, 160);

    // Candidate hands / keyboard silhouette
    ctx.fillStyle = "#334155";
    ctx.fillRect(60, 200, W - 120, 70);

    // Flag box if phone detected
    if (flag === "phone") {
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(140, 180, 80, 90);
      ctx.fillStyle = "#F59E0B";
      ctx.font = "bold 11px 'JetBrains Mono', monospace";
      ctx.fillText("OBJECT: PHONE [0.94]", 140, 172);
    }

    // Telemetry footer
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, H - 46, W, 46);

    ctx.fillStyle = "#9EADA0";
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.fillText("ANGLE: 45° DIAGONAL // DESK+LAPTOP", 20, H - 24);

    if (threeRef.current.phoneScreenTexture) {
      threeRef.current.phoneScreenTexture.needsUpdate = true;
    }
  };

  /* ───────── 3. THREE.JS SCENE SETUP ───────── */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setClearColor(PALETTE.bgIvory);

    // Scene
    const scene = new THREE.Scene();

    // Camera
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(-0.9, 2.1, 4.4);
    camera.lookAt(0, 0.72, 0);

    threeRef.current.scene = scene;
    threeRef.current.camera = camera;
    threeRef.current.renderer = renderer;

    // Initial cam positions
    threeRef.current.currentCamPos.copy(camera.position);
    threeRef.current.targetCamPos.copy(camera.position);
    threeRef.current.currentLookAt.set(0, 0.72, 0);
    threeRef.current.targetLookAt.set(0, 0.72, 0);

    /* ───────── Lighting (Calm Sunlit Architectural Room) ───────── */
    // Warm morning natural sunlight through large window on left
    const sunLight = new THREE.DirectionalLight(0xfff8ee, 2.6);
    sunLight.position.set(-5.5, 7.5, -3.2);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 25;
    sunLight.shadow.camera.left = -4;
    sunLight.shadow.camera.right = 4;
    sunLight.shadow.camera.top = 4;
    sunLight.shadow.camera.bottom = -4;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);

    // Ambient Sky + Bounce Fill Light
    const hemiLight = new THREE.HemisphereLight(0xeef4fa, 0xe5dfd4, 1.25);
    scene.add(hemiLight);

    // Subtle soft fill point light near desk
    const deskFill = new THREE.PointLight(0xfffaec, 0.9, 8);
    deskFill.position.set(0.5, 2.4, 2);
    scene.add(deskFill);

    /* ───────── Architectural Room Meshes ───────── */
    // Pale Oak Floor
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xdecbb4,
      roughness: 0.65,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    scene.add(floor);

    // Warm Off-White Back Wall
    const wallGeo = new THREE.PlaneGeometry(24, 12);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xf6f4ed,
      roughness: 0.9,
    });
    const backWall = new THREE.Mesh(wallGeo, wallMat);
    backWall.position.set(0, 5.98, -4.5);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Left Wall with Window Cutout Frame
    const leftWall = new THREE.Mesh(wallGeo, wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-6, 5.98, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    // Window Mullions (creates diagonal sunlight architectural shadows)
    const windowFrameGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xe0ddd4, roughness: 0.5 });
    for (let i = -1.5; i <= 1.5; i += 1) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 6, 0.06), frameMat);
      bar.position.set(-5.9, 4, i * 1.4);
      bar.castShadow = true;
      windowFrameGroup.add(bar);
    }
    const hBar1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 4.4), frameMat);
    hBar1.position.set(-5.9, 3, 0);
    hBar1.castShadow = true;
    windowFrameGroup.add(hBar1);
    const hBar2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 4.4), frameMat);
    hBar2.position.set(-5.9, 5, 0);
    hBar2.castShadow = true;
    windowFrameGroup.add(hBar2);
    scene.add(windowFrameGroup);

    /* ───────── Pale Oak Wood Desk ───────── */
    const deskGroup = new THREE.Group();

    // Tabletop (pale oak with bevelled edges)
    const topGeo = new THREE.BoxGeometry(3.2, 0.08, 1.6);
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0xc8aa80,
      roughness: 0.45,
      metalness: 0.02,
    });
    const deskTop = new THREE.Mesh(topGeo, deskMat);
    deskTop.position.set(0, 0.72, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    deskGroup.add(deskTop);

    // Minimalist cylindrical legs
    const legGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.72, 16);
    const legMat = new THREE.MeshStandardMaterial({
      color: 0xe2ded4,
      roughness: 0.35,
      metalness: 0.4,
    });
    const legPositions = [
      [-1.48, 0.36, -0.68],
      [1.48, 0.36, -0.68],
      [-1.48, 0.36, 0.68],
      [1.48, 0.36, 0.68],
    ];
    legPositions.forEach(([x, y, z]) => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(x, y, z);
      leg.castShadow = true;
      leg.receiveShadow = true;
      deskGroup.add(leg);
    });
    scene.add(deskGroup);

    /* ───────── Detailed 3D Laptop ───────── */
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(-0.15, 0.76, 0.05);

    const metalChassisMat = new THREE.MeshStandardMaterial({
      color: 0xd9dade,
      metalness: 0.7,
      roughness: 0.28,
    });
    const keyboardMat = new THREE.MeshStandardMaterial({
      color: 0x23272e,
      roughness: 0.8,
    });

    // Base chassis
    const baseGeo = new THREE.BoxGeometry(0.72, 0.02, 0.52);
    const baseMesh = new THREE.Mesh(baseGeo, metalChassisMat);
    baseMesh.position.y = 0.01;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    laptopGroup.add(baseMesh);

    // Keyboard well & Trackpad
    const trackpad = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.002, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xd0d2d6, roughness: 0.4 })
    );
    trackpad.position.set(0, 0.021, 0.14);
    laptopGroup.add(trackpad);

    const keys = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.003, 0.26), keyboardMat);
    keys.position.set(0, 0.021, -0.09);
    laptopGroup.add(keys);

    // Screen Lid (Opened at 105 degrees)
    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.02, -0.25);
    lidGroup.rotation.x = -Math.PI * 0.58; // open angle

    const lidBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.48, 0.014),
      metalChassisMat
    );
    lidBezel.position.set(0, 0.24, 0);
    lidBezel.castShadow = true;
    lidGroup.add(lidBezel);

    // Webcam lens dot
    const camDot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.002, 12),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    camDot.rotation.x = Math.PI / 2;
    camDot.position.set(0, 0.465, 0.008);
    lidGroup.add(camDot);

    // Dynamic Display Texture
    const laptopCanvas = laptopScreenCanvasRef.current;
    let laptopTexture = null;
    if (laptopCanvas) {
      laptopTexture = new THREE.CanvasTexture(laptopCanvas);
      laptopTexture.minFilter = THREE.LinearFilter;
      laptopTexture.magFilter = THREE.LinearFilter;
    }
    threeRef.current.laptopScreenTexture = laptopTexture;

    const screenMat = new THREE.MeshBasicMaterial({
      map: laptopTexture,
      toneMapped: false,
    });
    const screenGeo = new THREE.PlaneGeometry(0.67, 0.43);
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 0.235, 0.008);
    lidGroup.add(screenMesh);
    threeRef.current.laptopScreenMesh = screenMesh;

    laptopGroup.add(lidGroup);
    scene.add(laptopGroup);

    /* ───────── Detailed 3D Smartphone on Adjustable Stand ───────── */
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(0.62, 0.76, 0.12);
    phoneGroup.rotation.y = -Math.PI * 0.28; // angled diagonally toward desk & student

    // Stand base & vertical bracket
    const standMat = new THREE.MeshStandardMaterial({
      color: 0xc8c9ce,
      metalness: 0.6,
      roughness: 0.35,
    });
    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 24), standMat);
    standBase.position.y = 0.006;
    standBase.castShadow = true;
    phoneGroup.add(standBase);

    const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 16), standMat);
    standStem.position.set(0, 0.11, 0);
    standStem.castShadow = true;
    phoneGroup.add(standStem);

    const standPlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.01), standMat);
    standPlate.position.set(0, 0.22, 0);
    standPlate.rotation.x = -Math.PI * 0.08;
    phoneGroup.add(standPlate);

    // Phone body
    const phoneBody = new THREE.Group();
    phoneBody.position.set(0, 0.23, 0.012);
    phoneBody.rotation.x = -Math.PI * 0.08;

    const phoneCase = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.32, 0.014),
      new THREE.MeshStandardMaterial({ color: 0x1f242d, roughness: 0.3, metalness: 0.5 })
    );
    phoneCase.castShadow = true;
    phoneBody.add(phoneCase);

    // Rear camera bump (facing diagonally back toward student)
    const camBump = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.06, 0.006),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 })
    );
    camBump.position.set(-0.045, 0.11, -0.009);
    phoneBody.add(camBump);

    // Phone Screen (Dynamic Canvas)
    const phoneCanvas = phoneScreenCanvasRef.current;
    let phoneTexture = null;
    if (phoneCanvas) {
      phoneTexture = new THREE.CanvasTexture(phoneCanvas);
      phoneTexture.minFilter = THREE.LinearFilter;
    }
    threeRef.current.phoneScreenTexture = phoneTexture;

    const phoneScreenMat = new THREE.MeshBasicMaterial({
      map: phoneTexture,
      toneMapped: false,
    });
    const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.305), phoneScreenMat);
    phoneScreen.position.set(0, 0, 0.008);
    phoneBody.add(phoneScreen);

    phoneGroup.add(phoneBody);
    scene.add(phoneGroup);

    /* ───────── Desk Decor: Ceramic Pot + Green Plant ───────── */
    const plantGroup = new THREE.Group();
    plantGroup.position.set(-1.22, 0.76, -0.42);

    const potMat = new THREE.MeshStandardMaterial({
      color: 0xf1efe9,
      roughness: 0.6,
      metalness: 0.05,
    });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 24), potMat);
    pot.position.y = 0.08;
    pot.castShadow = true;
    pot.receiveShadow = true;
    plantGroup.add(pot);

    // Sculptural green leaves
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x486b54,
      roughness: 0.5,
    });
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), leafMat);
      leaf.scale.set(0.6, 1.8, 0.15);
      const angle = (i * Math.PI * 2) / 5;
      leaf.rotation.set(0.4, angle, 0.3);
      leaf.position.set(Math.sin(angle) * 0.04, 0.18, Math.cos(angle) * 0.04);
      leaf.castShadow = true;
      plantGroup.add(leaf);
    }
    scene.add(plantGroup);

    /* ───────── Ceramic Mug ───────── */
    const mugMat = new THREE.MeshStandardMaterial({ color: 0xded8cc, roughness: 0.4 });
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.11, 20), mugMat);
    mug.position.set(-0.75, 0.815, 0.28);
    mug.castShadow = true;
    scene.add(mug);

    /* ───────── Translucent Connection Beam (WebRTC Handshake) ───────── */
    const curvePoints = [
      new THREE.Vector3(0.18, 0.84, 0.05), // laptop corner
      new THREE.Vector3(0.38, 1.05, 0.1),  // arched path
      new THREE.Vector3(0.58, 0.96, 0.12), // phone lens
    ];
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.005, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x7896a8,
      transparent: true,
      opacity: 0.45,
    });
    const connectionMesh = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(connectionMesh);

    // Glowing data packets traveling along the beam
    const packetGeo = new THREE.SphereGeometry(0.012, 12, 12);
    const packetMat = new THREE.MeshBasicMaterial({ color: 0x9eada0 });
    const packet = new THREE.Mesh(packetGeo, packetMat);
    scene.add(packet);
    threeRef.current.dataPacket = packet;
    threeRef.current.dataCurve = curve;

    /* ───────── Window Resize Handler ───────── */
    const handleResize = () => {
      if (!canvas || !renderer || !camera) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener("resize", handleResize);

    /* ───────── Render & Smooth Lerp Loop ───────── */
    let clock = new THREE.Clock();
    const animate = () => {
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Smooth camera position and lookAt interpolation (Apple-style buttery damping)
      const t = 0.07;
      threeRef.current.currentCamPos.lerp(threeRef.current.targetCamPos, t);
      threeRef.current.currentLookAt.lerp(threeRef.current.targetLookAt, t);

      // Mouse parallax offset (subtle natural drift)
      const mX = threeRef.current.mouseOffset.x * 0.12;
      const mY = threeRef.current.mouseOffset.y * 0.08;

      camera.position.x = threeRef.current.currentCamPos.x + mX;
      camera.position.y = threeRef.current.currentCamPos.y - mY;
      camera.position.z = threeRef.current.currentCamPos.z;

      camera.lookAt(
        threeRef.current.currentLookAt.x,
        threeRef.current.currentLookAt.y,
        threeRef.current.currentLookAt.z
      );

      // Data packet motion along curve
      if (threeRef.current.dataPacket && threeRef.current.dataCurve) {
        const u = (elapsed * 0.35) % 1;
        const pt = threeRef.current.dataCurve.getPoint(u);
        threeRef.current.dataPacket.position.copy(pt);
      }

      renderer.render(scene, camera);
      threeRef.current.animFrameId = requestAnimationFrame(animate);
    };

    threeRef.current.animFrameId = requestAnimationFrame(animate);

    // Initial draw on laptop & phone
    updateLaptopScreen("welcome");
    updatePhoneScreen("welcome");

    return () => {
      window.removeEventListener("resize", handleResize);
      if (threeRef.current.animFrameId) {
        cancelAnimationFrame(threeRef.current.animFrameId);
      }
      renderer.dispose();
    };
  }, []);

  /* ───────── 4. MOUSE PARALLAX TRACKER ───────── */
  const handleMouseMove = (e) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const x = (e.clientX / w) * 2 - 1;
    const y = (e.clientY / h) * 2 - 1;
    threeRef.current.mouseOffset = { x, y };
  };

  /* ───────── 5. SCROLL PROGRESS & STORY CHAPTER SYNC ───────── */
  useEffect(() => {
    const handleScroll = () => {
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const totalScroll = container.offsetHeight - window.innerHeight;
      const currentScroll = -rect.top;

      if (totalScroll <= 0) return;

      const progress = Math.max(0, Math.min(1, currentScroll / totalScroll));
      setScrollProgress(progress);

      // Calculate corresponding chapter index (0 to 7)
      const numChapters = CHAPTERS.length;
      const rawIndex = progress * (numChapters - 1);
      const chapterIdx = Math.round(rawIndex);
      const clampedIdx = Math.max(0, Math.min(numChapters - 1, chapterIdx));

      if (clampedIdx !== activeChapterIndex) {
        setActiveChapterIndex(clampedIdx);
      }

      // Smoothly update 3D Camera target based on continuous progress
      // Interpolate between current chapter camera and next chapter camera
      const lower = Math.floor(rawIndex);
      const upper = Math.min(numChapters - 1, lower + 1);
      const factor = rawIndex - lower;

      const camA = CHAPTERS[lower].camera;
      const camB = CHAPTERS[upper].camera;

      threeRef.current.targetCamPos.set(
        camA.pos[0] + (camB.pos[0] - camA.pos[0]) * factor,
        camA.pos[1] + (camB.pos[1] - camA.pos[1]) * factor,
        camA.pos[2] + (camB.pos[2] - camA.pos[2]) * factor
      );

      threeRef.current.targetLookAt.set(
        camA.target[0] + (camB.target[0] - camA.target[0]) * factor,
        camA.target[1] + (camB.target[1] - camA.target[1]) * factor,
        camA.target[2] + (camB.target[2] - camA.target[2]) * factor
      );

      // Update screen state
      const targetState = CHAPTERS[clampedIdx].screenState;
      updateLaptopScreen(targetState, simulatedFlag);
      updatePhoneScreen(targetState, simulatedFlag);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [activeChapterIndex, simulatedFlag]);

  /* ───────── 6. INTERACTIVE CHAPTER JUMP ───────── */
  const jumpToChapter = (idx) => {
    const container = containerRef.current;
    if (!container) return;
    const totalScroll = container.offsetHeight - window.innerHeight;
    const targetScrollTop = container.offsetTop + (idx / (CHAPTERS.length - 1)) * totalScroll;
    window.scrollTo({ top: targetScrollTop, behavior: "smooth" });
  };

  /* ───────── 7. SIMULATION CONTROLS (TESTING GUARDS LIVE) ───────── */
  const triggerSimulation = (type) => {
    setSimulatedFlag(type);
    if (type === "phone") {
      setSimulatedTrust(86);
      updateLaptopScreen("ai_guard", "phone");
      updatePhoneScreen("ai_guard", "phone");
    } else if (type === "mic_drop") {
      updateLaptopScreen("paused", null);
      updatePhoneScreen("paused", null);
    } else {
      setSimulatedTrust(98);
      updateLaptopScreen(activeChapter.screenState, null);
      updatePhoneScreen(activeChapter.screenState, null);
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative w-full"
      style={{
        height: "650vh", // Generous track length for weighted, cinematic scroll
        backgroundColor: PALETTE.bgIvory,
      }}
    >
      {/* Hidden 2D canvases for high-res dynamic 3D screen textures */}
      <canvas
        ref={laptopScreenCanvasRef}
        width={1024}
        height={640}
        style={{ display: "none" }}
      />
      <canvas
        ref={phoneScreenCanvasRef}
        width={360}
        height={720}
        style={{ display: "none" }}
      />

      {/* ───────── STICKY 3D VIEWPORT CONTAINER ───────── */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Three.js WebGL Canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full outline-none"
        />

        {/* Subtle Ambient Sunlight Glow overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 55% at 20% 25%, rgba(255,248,235,0.4) 0%, transparent 70%)",
          }}
        />

        {/* ───────── TOP BAR: BRAND & LIVE TELEMETRY ───────── */}
        <header className="pointer-events-none absolute left-0 right-0 top-0 z-20 flex items-center justify-between px-6 py-5 md:px-12">
          <div className="pointer-events-auto flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-black/5">
              <ShieldCheck size={20} className="text-[#7896A8]" />
            </div>
            <div>
              <span className="font-['Space_Grotesk'] text-base font-bold tracking-tight text-[#252A2D]">
                Verity
              </span>
              <span className="ml-2 rounded bg-[#E8E7E1] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#6B7280]">
                3D SCROLL STORYBOARD
              </span>
            </div>
          </div>

          {/* Quick links & CTA */}
          <div className="pointer-events-auto flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 shadow-sm backdrop-blur ring-1 ring-black/5 md:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#10B981]" />
              <span className="font-mono text-xs font-medium text-[#252A2D]">
                Shot {activeChapter.num} / 07 · {activeChapter.id.toUpperCase()}
              </span>
            </div>

            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-[#252A2D] px-5 py-2 text-xs font-semibold text-white no-underline shadow-md transition-all hover:bg-[#1E293B]"
            >
              Get Started <ArrowRight size={14} />
            </Link>
          </div>
        </header>

        {/* ───────── CINEMATIC SCROLL STORYTELLING HUD OVERLAY ───────── */}
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-6 md:p-12">
          {/* Chapter Title & Text Box (Fades dynamically per shot) */}
          <div className="mt-16 max-w-xl md:mt-20">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1 shadow-sm backdrop-blur ring-1 ring-black/5">
              <span className="font-mono text-[11px] font-bold tracking-wider text-[#7896A8]">
                {activeChapter.num} // {activeChapter.badge}
              </span>
            </div>

            <h1 className="mt-4 font-['Space_Grotesk'] text-3xl font-extrabold leading-[1.12] tracking-tight text-[#252A2D] md:text-5xl">
              {activeChapter.title}
            </h1>

            <p className="mt-3 text-base leading-relaxed text-[#6B7280] md:text-lg">
              {activeChapter.subtitle}
            </p>

            <div className="mt-5 flex items-center gap-3 text-xs font-semibold text-[#7896A8]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E8E7E1]">
                <CheckCircle2 size={13} className="text-[#10B981]" />
              </span>
              <span>{activeChapter.action}</span>
            </div>
          </div>

          {/* Interactive Inspection & Simulation Strip (Chapters 04 & 05) */}
          {(activeChapterIndex === 4 || activeChapterIndex === 5) && (
            <div className="pointer-events-auto mx-auto mb-20 flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-white/90 p-2 shadow-lg backdrop-blur ring-1 ring-black/5">
              <span className="px-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                Live Stress-Test:
              </span>
              <button
                onClick={() => triggerSimulation("phone")}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  simulatedFlag === "phone"
                    ? "bg-[#D97706] text-white"
                    : "bg-[#F7F5EF] text-[#252A2D] hover:bg-[#E8E7E1]"
                }`}
              >
                <Smartphone size={13} />
                Simulate Phone in Frame
              </button>
              <button
                onClick={() => triggerSimulation("mic_drop")}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  simulatedFlag === "mic_drop"
                    ? "bg-[#D97706] text-white"
                    : "bg-[#F7F5EF] text-[#252A2D] hover:bg-[#E8E7E1]"
                }`}
              >
                <AlertTriangle size={13} />
                Simulate Mic Disconnect
              </button>
              <button
                onClick={() => triggerSimulation(null)}
                className="flex items-center gap-1.5 rounded-xl bg-[#F7F5EF] px-3 py-1.5 text-xs font-semibold text-[#252A2D] hover:bg-[#E8E7E1]"
              >
                <RotateCcw size={13} />
                Reset Nominal
              </button>
            </div>
          )}

          {/* ───────── BOTTOM NAVIGATION & CHAPTER STEPPER ───────── */}
          <div className="pointer-events-auto flex flex-col items-center justify-between gap-4 border-t border-[#E8E7E1]/80 pt-4 md:flex-row">
            {/* Scroll Progress Bar */}
            <div className="flex w-full items-center gap-3 md:w-auto">
              <span className="font-mono text-xs font-medium text-[#6B7280]">
                {Math.round(scrollProgress * 100)}%
              </span>
              <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[#E8E7E1]">
                <div
                  className="h-full rounded-full bg-[#7896A8] transition-all duration-150"
                  style={{ width: `${scrollProgress * 100}%` }}
                />
              </div>
            </div>

            {/* Chapter Stepper Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {CHAPTERS.map((chap, idx) => (
                <button
                  key={chap.id}
                  onClick={() => jumpToChapter(idx)}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    idx === activeChapterIndex
                      ? "bg-[#252A2D] text-white shadow-sm"
                      : "bg-white/80 text-[#6B7280] hover:bg-white hover:text-[#252A2D]"
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-70">
                    {chap.num}
                  </span>
                  <span className="hidden md:inline">{chap.id.replace("-", " ")}</span>
                </button>
              ))}
            </div>

            {/* Scroll Prompt Arrow */}
            <div className="hidden items-center gap-1 font-mono text-[11px] text-[#6B7280] md:flex">
              <span>Scroll to scrub story</span>
              <ChevronDown size={14} className="animate-bounce" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
