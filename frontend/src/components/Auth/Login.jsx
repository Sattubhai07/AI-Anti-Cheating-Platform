import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import {
  ShieldCheck,
  Mail,
  LockKeyhole,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  ChevronRight,
  Camera,
  Smartphone,
  Wifi,
  ScanFace,
  Sparkles,
} from "lucide-react";
import { loginUser } from "../../api";
import { useAuth } from "../../AuthContext";

const cx = (...a) => a.filter(Boolean).join(" ");
const displayFont = { fontFamily: '"Space Grotesk", ui-sans-serif, system-ui, sans-serif' };
const monoFont = { fontFamily: '"JetBrains Mono", ui-monospace, monospace' };
const ease = [0.22, 1, 0.36, 1];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } };
const word = {
  hidden: { opacity: 0, y: 26, filter: "blur(10px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.65, ease } },
};

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-11 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15";
const iconCls =
  "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-600";

const checklist = [
  { icon: Camera, title: "Camera & mic", text: "Allow both when your browser asks." },
  { icon: Smartphone, title: "Phone nearby", text: "Scan a QR code to add the second camera." },
  { icon: Wifi, title: "Steady network", text: "Pick a quiet spot with stable Wi-Fi." },
];

function Orb({ className, x, y, duration }) {
  return (
    <motion.div
      aria-hidden="true"
      className={cx("pointer-events-none absolute rounded-full blur-3xl", className)}
      animate={{ x, y, scale: [1, 1.15, 0.95, 1] }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

function PreviewCard() {
  return (
    <motion.div
      animate={{ y: [0, -8, 0] }}
      transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      className="rounded-3xl border border-white bg-white/80 p-4 shadow-2xl shadow-indigo-500/15 ring-1 ring-slate-200/70 backdrop-blur-xl"
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <span style={monoFont} className="whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
          <span className="hidden sm:inline">Live exam · </span>Simulated preview
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          LIVE
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1.35fr_1fr]">
        {/* camera tile (stays dark, like the real proctoring view) */}
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950">
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 30% 20%, #2dd4bf55, transparent 55%)" }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative flex h-24 w-24 items-center justify-center">
              <span className="absolute left-0 top-0 h-5 w-5 rounded-tl-lg border-l-2 border-t-2 border-teal-300" />
              <span className="absolute right-0 top-0 h-5 w-5 rounded-tr-lg border-r-2 border-t-2 border-teal-300" />
              <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-teal-300" />
              <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-teal-300" />
              <ScanFace size={44} strokeWidth={1.4} className="text-teal-200" />
            </div>
          </div>
          <motion.div
            className="absolute inset-x-0 h-12 bg-gradient-to-b from-transparent via-teal-300/25 to-transparent"
            animate={{ top: ["-20%", "100%"] }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          />
          <span style={monoFont} className="absolute bottom-2.5 left-2.5 rounded-md bg-slate-950/70 px-2 py-1 text-[10px] text-teal-200 backdrop-blur">
            Face centred · 1 person
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
            <div style={monoFont} className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">Trust score</div>
            <div className="mt-1 flex items-baseline gap-1">
              <span style={displayFont} className="text-3xl font-bold text-slate-900">98</span>
              <span className="text-xs font-medium text-slate-400">/100</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-teal-500 to-indigo-500"
                initial={{ width: 0 }}
                animate={{ width: "98%" }}
                transition={{ duration: 1.6, delay: 0.8, ease }}
              />
            </div>
          </div>
          <div className="flex-1 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
            <div style={monoFont} className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">Room audio</div>
            <div className="mt-2.5 flex h-8 items-end gap-1" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <motion.span
                  key={i}
                  className="w-1.5 rounded-full bg-gradient-to-t from-indigo-500 to-teal-400"
                  animate={{ height: ["25%", `${45 + ((i * 37) % 55)}%`, "20%"] }}
                  transition={{ duration: 1.2 + (i % 4) * 0.25, repeat: Infinity, ease: "easeInOut", delay: i * 0.08 }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const Login = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const cardRef = useRef(null);

  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("session") === "expired") {
      setSessionExpired(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await loginUser({
        ...form,
        email: form.email.trim().toLowerCase(),
      });

      login(res.data.user, res.data.token);
      navigate(
        res.data.user.role === "teacher" ? "/teacher/dashboard" : "/student/exams"
      );
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Check credentials.");

      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { x: -10 },
          { x: 0, duration: 0.4, ease: "elastic.out(1, 0.2)" }
        );
      }
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="relative min-h-[calc(100vh-64px)] flex-1 overflow-hidden bg-gradient-to-b from-slate-50 via-white to-indigo-50/70 px-5 pb-20 pt-10 font-sans text-slate-600 md:pt-16">
      {/* animated light background */}
      <Orb className="-left-24 top-0 h-[26rem] w-[26rem] bg-teal-300/40" x={[0, 50, -20, 0]} y={[0, -30, 25, 0]} duration={18} />
      <Orb className="right-0 top-10 h-[28rem] w-[28rem] bg-indigo-300/40" x={[0, -40, 20, 0]} y={[0, 35, -20, 0]} duration={22} />
      <Orb className="bottom-0 left-1/3 h-[22rem] w-[22rem] bg-violet-300/30" x={[0, 30, -30, 0]} y={[0, -25, 15, 0]} duration={26} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, #000 30%, transparent 75%)",
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, #000 30%, transparent 75%)",
        }}
      />

      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        {/* ============ Left: context ============ */}
        <motion.div variants={container} initial="hidden" animate="show" className="order-2 lg:order-1">
          <motion.div
            variants={fadeUp}
            className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-4 py-1.5 shadow-sm backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-500 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-500" />
            </span>
            <span style={monoFont} className="text-[11px] font-medium uppercase tracking-[0.2em] text-indigo-700">
              Verity · Exam integrity
            </span>
          </motion.div>

          <h1 style={displayFont} className="mt-6 text-4xl font-bold leading-[1.05] tracking-tight text-slate-900 md:text-6xl">
            {["Sit", "your", "exam,"].map((w) => (
              <motion.span key={w} variants={word} className="mr-[0.25em] inline-block">
                {w}
              </motion.span>
            ))}
            <br />
            {["not", "your", "nerves."].map((w) => (
              <motion.span
                key={w}
                variants={word}
                className="mr-[0.25em] inline-block bg-gradient-to-r from-indigo-600 via-violet-500 to-teal-500 bg-clip-text text-transparent"
              >
                {w}
              </motion.span>
            ))}
          </h1>

          <motion.p variants={fadeUp} className="mt-5 max-w-lg text-base leading-relaxed text-slate-500 md:text-lg">
            Sign in to take an exam or review live results. Two cameras and real-time checks keep every exam fair, and
            every flag comes with evidence.
          </motion.p>

          <motion.div variants={fadeUp} className="mt-10 max-w-xl">
            <PreviewCard />
          </motion.div>

          <motion.div variants={fadeUp} className="mt-8 max-w-xl">
            <div style={monoFont} className="mb-3 text-[11px] font-medium uppercase tracking-[0.22em] text-slate-400">
              Before you start an exam
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {checklist.map(({ icon: Icon, title, text }) => (
                <motion.div
                  key={title}
                  whileHover={{ y: -5 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur transition-shadow hover:shadow-lg hover:shadow-indigo-500/10"
                >
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-teal-50 text-indigo-600 ring-1 ring-indigo-100">
                    <Icon size={17} />
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{title}</div>
                  <div className="mt-1 text-[13px] leading-snug text-slate-500">{text}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </motion.div>

        {/* ============ Right: form ============ */}
        <div className="order-1 lg:order-2">
          <div ref={cardRef} className="mx-auto w-full max-w-md">
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 110, damping: 18, delay: 0.1 }}
              className="relative overflow-hidden rounded-3xl border border-white bg-white/85 p-7 shadow-2xl shadow-indigo-500/15 ring-1 ring-slate-200/70 backdrop-blur-xl sm:p-9"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-400 via-indigo-500 to-violet-500" />

              <div className="mb-7 text-center">
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
                  className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 via-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/35"
                >
                  <ShieldCheck size={26} />
                </motion.div>
                <h2 style={displayFont} className="text-2xl font-bold text-slate-900">Welcome back</h2>
                <p className="mt-1.5 text-sm text-slate-500">Sign in to your Verity workspace</p>
              </div>

              <AnimatePresence>
                {sessionExpired && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800"
                  >
                    <ShieldCheck size={16} className="mt-0.5 shrink-0" />
                    <div className="flex flex-col text-sm">
                      <strong className="font-semibold">Session expired</strong>
                      <span className="text-amber-700">Please sign in again to resume.</span>
                    </div>
                  </motion.div>
                )}
                {error && (
                  <motion.div
                    key="err"
                    role="alert"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                  >
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={submit} className="space-y-5">
                <div>
                  <label htmlFor="login-email" className="mb-2 block text-[13px] font-semibold text-slate-700">
                    Email
                  </label>
                  <div className="group relative">
                    <Mail size={16} className={iconCls} />
                    <input
                      id="login-email"
                      className={inputCls}
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="you@university.edu"
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label htmlFor="login-password" className="text-[13px] font-semibold text-slate-700">
                      Password
                    </label>
                    <Link to="/contact" className="text-xs font-semibold text-indigo-600 no-underline hover:text-indigo-800 hover:underline">
                      Forgot password?
                    </Link>
                  </div>
                  <div className="group relative">
                    <LockKeyhole size={16} className={iconCls} />
                    <input
                      id="login-password"
                      className={inputCls}
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="••••••••••••"
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={loading ? undefined : { y: -2, scale: 1.01 }}
                  whileTap={loading ? undefined : { scale: 0.98 }}
                  className={cx(
                    "group relative inline-flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl border-0 bg-gradient-to-r from-indigo-600 to-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30",
                    loading && "cursor-not-allowed opacity-80",
                  )}
                >
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  {loading ? (
                    <span className="relative flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Signing in…
                    </span>
                  ) : (
                    <span className="relative flex items-center gap-2">
                      Sign in
                      <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  )}
                </motion.button>
              </form>

              <div style={monoFont} className="my-6 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.25em] text-slate-300">
                <span className="h-px flex-1 bg-slate-200" />
                or
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/register"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 no-underline shadow-sm transition-colors hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
                >
                  <Sparkles size={15} />
                  Create new account
                </Link>
              </motion.div>

              <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-500">
                <span>Having trouble signing in?</span>
                <Link to="/contact" className="inline-flex items-center font-semibold text-slate-700 no-underline hover:text-indigo-700">
                  Contact support <ChevronRight size={13} />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login; 