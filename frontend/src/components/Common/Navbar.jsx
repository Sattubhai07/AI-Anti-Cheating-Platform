import React, { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  Menu,
  X,
  LayoutDashboard,
  FilePlus2,
  Sparkles,
  Compass,
  ClipboardCheck,
  GraduationCap,
  UserRound,
  Bell,
  LogOut,
  ChevronDown,
  ShieldCheck,
  Mail,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "../../AuthContext";
import { emitExamSubmitted } from "../../api";
import PremiumModal from "./PremiumModal";

const cx = (...a) => a.filter(Boolean).join(" ");
const displayFont = {
  fontFamily: '"Space Grotesk", ui-sans-serif, system-ui, sans-serif',
};
const monoFont = {
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
};

const dropdownMotion = {
  initial: { opacity: 0, y: -8, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -8, scale: 0.97 },
  transition: { type: "spring", stiffness: 420, damping: 32 },
};

const drawerList = {
  open: { transition: { staggerChildren: 0.05, delayChildren: 0.08 } },
  closed: {},
};
const drawerItem = {
  closed: { opacity: 0, x: 20 },
  open: { opacity: 1, x: 0 },
};

const menuItem =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-xl border-0 bg-transparent px-3 py-2.5 text-left text-sm font-medium text-[#5C6266] no-underline transition-colors hover:bg-[#F7F5EF] hover:text-[#252A2D]";

const iconBtn =
  "flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#E8E7E1] bg-white text-[#5C6266] shadow-[0_1px_2px_rgba(37,42,45,0.04)] transition-all hover:border-[#C7A77E] hover:bg-[#FAF8F4] hover:text-[#252A2D]";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [showExamLock, setShowExamLock] = useState(false);
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false);

  const profileRef = useRef(null);
  const notificationRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (
        notificationRef.current &&
        !notificationRef.current.contains(e.target)
      ) {
        setNotificationOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
    setNotificationOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!location.hash) return undefined;
    const id = location.hash.slice(1);
    const t = setTimeout(() => {
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => clearTimeout(t);
  }, [location.pathname, location.hash]);

  const handleHashClick = (path) => {
    if (path.includes("#") && location.pathname === "/") {
      document
        .getElementById(path.split("#")[1])
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const isExamInProgress = () => {
    return Boolean(sessionStorage.getItem("ai_proctoring_active_exam"));
  };

  const guardExamNavigation = (e, destination) => {
    if (!isExamInProgress()) {
      return;
    }
    if (
      location.pathname === destination ||
      location.pathname.startsWith(`${destination}/`)
    ) {
      return;
    }

    e.preventDefault();
    setMobileOpen(false);
    setProfileOpen(false);
    setNotificationOpen(false);
    setShowExamLock(true);
  };

  const handleLogout = () => {
    if (isExamInProgress()) {
      setProfileOpen(false);
      setShowExamLock(true);
      return;
    }

    setProfileOpen(false);
    logout();
    navigate("/login");
  };

  const isTeacher = user?.role === "teacher" || user?.role === "admin";
  const isStudent = user?.role === "student";

  const studentLinks = [
    { label: "Exams", path: "/student/exams", icon: GraduationCap },
    { label: "Results", path: "/student/results", icon: ClipboardCheck },
  ];

  const teacherLinks = [
    { label: "Dashboard", path: "/teacher/dashboard", icon: LayoutDashboard },
    { label: "Create Exam", path: "/teacher/create-exam", icon: FilePlus2 },
    { label: "AI Generator", path: "/teacher/ai-generator", icon: Sparkles },
  ];

  const publicLinks = [
    { label: "Architecture", path: "/about", icon: Compass },
    { label: "Privacy & Ethics", path: "/privacy-terms", icon: ShieldCheck },
    { label: "Contact", path: "/contact", icon: Mail },
  ];

  const roleAccent = isTeacher
    ? {
        text: "text-[#4F705B]",
        pillBg: "bg-[#EDF3EE]",
        pillBorder: "border-[#9EADA0]/50",
        dot: "bg-[#4F705B]",
      }
    : isStudent
      ? {
          text: "text-[#5A7D94]",
          pillBg: "bg-[#EEF3F6]",
          pillBorder: "border-[#7896A8]/40",
          dot: "bg-[#5A7D94]",
        }
      : {
          text: "text-[#A8875E]",
          pillBg: "bg-[#F5EFE6]",
          pillBorder: "border-[#C7A77E]/45",
          dot: "bg-[#A8875E]",
        };

  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    mass: 0.3,
  });
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    return scrollY.on("change", (latest) => {
      setScrolled(latest > 12);
    });
  }, [scrollY]);

  const subtitle = user
    ? isTeacher
      ? "Educator Console"
      : "Candidate Portal"
    : "Exam Integrity";
  const homePath = user
    ? isTeacher
      ? "/teacher/dashboard"
      : "/student/exams"
    : "/";

  const links = isTeacher
    ? teacherLinks
    : isStudent
      ? studentLinks
      : publicLinks;

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const getInitials = (name) =>
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "VR";

  return (
    <>
      <motion.header
        initial={{ y: -64, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 160, damping: 24 }}
        className="sticky top-0 z-[1000] w-full border-b border-[#E8E7E1] bg-[#F7F5EF]/90 font-sans text-[#252A2D] shadow-[0_1px_0_rgba(37,42,45,0.03),0_12px_28px_-20px_rgba(37,42,45,0.22)] backdrop-blur-xl"
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* ===== Brand ===== */}
          <Link
            to={homePath}
            onClick={(e) => guardExamNavigation(e, homePath)}
            className="group flex shrink-0 items-center gap-3 text-[#252A2D] no-underline"
            aria-label={
              user
                ? isTeacher
                  ? "Teacher Dashboard"
                  : "Student Exams"
                : "Verity home"
            }
          >
            <motion.div
              whileHover={{ rotate: -6, scale: 1.05 }}
              transition={{ type: "spring", stiffness: 320, damping: 16 }}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C7A77E]/35 bg-[#252A2D] text-[#F7F5EF] shadow-[0_4px_12px_-4px_rgba(37,42,45,0.35)]"
              aria-hidden="true"
            >
              <ShieldCheck size={18} strokeWidth={2.1} className="text-[#C7A77E]" />
            </motion.div>
            <div className="flex flex-col leading-none">
              <strong
                style={displayFont}
                className="text-[17px] font-bold tracking-[-0.03em] text-[#252A2D]"
              >
                Veri<span className="text-[#A8875E]">ty</span>
              </strong>
              <span
                style={monoFont}
                className="mt-1 hidden text-[9px] font-semibold uppercase tracking-[0.2em] text-[#7E858A] sm:block"
              >
                {subtitle}
              </span>
            </div>
          </Link>

          {/* ===== Center links (desktop) ===== */}
          <nav
            className="hidden items-center gap-1 rounded-full border border-[#E8E7E1] bg-[#FAF8F4]/90 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] lg:flex"
            aria-label="Primary navigation"
          >
            {links.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={(e) => {
                    guardExamNavigation(e, item.path);
                    handleHashClick(item.path);
                  }}
                  className={cx(
                    "group relative isolate flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium no-underline transition-colors",
                    active
                      ? "font-semibold text-[#252A2D]"
                      : "text-[#5C6266] hover:text-[#252A2D]",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="absolute inset-0 -z-10 rounded-full border border-[#E8E7E1] bg-white shadow-[0_2px_8px_-2px_rgba(37,42,45,0.08)]"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 32,
                      }}
                    />
                  )}
                  {Icon && (
                    <Icon
                      size={14}
                      strokeWidth={active ? 2.3 : 1.9}
                      className={
                        active
                          ? roleAccent.text
                          : "text-[#7E858A] transition-colors group-hover:text-[#252A2D]"
                      }
                      aria-hidden="true"
                    />
                  )}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* ===== Right actions ===== */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {user ? (
              <>
                <div
                  className={cx(
                    "hidden items-center gap-1.5 rounded-full border px-3 py-1 lg:flex",
                    roleAccent.pillBg,
                    roleAccent.pillBorder,
                  )}
                  aria-label={isTeacher ? "Teacher account" : "Student account"}
                >
                  <span
                    className="relative flex h-2 w-2"
                    aria-hidden="true"
                  >
                    <span
                      className={cx(
                        "absolute inline-flex h-full w-full animate-ping rounded-full opacity-55",
                        roleAccent.dot,
                      )}
                    />
                    <span
                      className={cx(
                        "relative inline-flex h-2 w-2 rounded-full",
                        roleAccent.dot,
                      )}
                    />
                  </span>
                  <span
                    style={monoFont}
                    className={cx(
                      "text-[10px] font-semibold uppercase tracking-[0.14em]",
                      roleAccent.text,
                    )}
                  >
                    {isTeacher ? "Teacher" : "Student"}
                  </span>
                </div>

                {/* Notifications */}
                <div className="relative" ref={notificationRef}>
                  <motion.button
                    type="button"
                    initial="rest"
                    whileHover="hover"
                    whileTap={{ scale: 0.94 }}
                    className={iconBtn}
                    aria-label="Notifications"
                    aria-expanded={notificationOpen}
                    aria-haspopup="true"
                    onClick={() => {
                      setNotificationOpen((p) => !p);
                      setProfileOpen(false);
                    }}
                  >
                    <motion.span
                      variants={{
                        rest: { rotate: 0 },
                        hover: {
                          rotate: [0, -12, 10, -6, 0],
                          transition: { duration: 0.5 },
                        },
                      }}
                      className="flex"
                    >
                      <Bell size={16} strokeWidth={2} aria-hidden="true" />
                    </motion.span>
                  </motion.button>

                  <AnimatePresence>
                    {notificationOpen && (
                      <motion.div
                        {...dropdownMotion}
                        className="absolute right-0 top-[calc(100%+10px)] z-[1100] w-[min(320px,calc(100vw-2rem))] origin-top-right rounded-2xl border border-[#E8E7E1] bg-white p-2.5 shadow-[0_20px_48px_-14px_rgba(37,42,45,0.18)]"
                        role="menu"
                        aria-label="Notifications"
                      >
                        <div className="flex items-center justify-between px-2.5 py-2">
                          <strong
                            style={displayFont}
                            className="text-sm font-bold text-[#252A2D]"
                          >
                            Notifications
                          </strong>
                          <button
                            className="cursor-pointer border-0 bg-transparent text-xs font-semibold text-[#5A7D94] hover:text-[#252A2D]"
                            type="button"
                          >
                            Mark read
                          </button>
                        </div>
                        <div className="flex flex-col items-center gap-1 rounded-xl border border-[#E8E7E1]/70 bg-[#FAF8F4] px-4 py-7 text-center text-[#7E858A]">
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E8E7E1] bg-white text-[#A8875E]">
                            <Bell size={18} strokeWidth={1.9} aria-hidden="true" />
                          </div>
                          <p className="mt-2 text-sm font-semibold text-[#252A2D]">
                            No new notifications
                          </p>
                          <span className="text-xs text-[#5C6266]">
                            You&apos;re all caught up
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* User menu */}
                <div className="relative" ref={profileRef}>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-[#E8E7E1] bg-white py-0 pl-1.5 pr-2.5 text-[#252A2D] shadow-[0_1px_2px_rgba(37,42,45,0.04)] transition-all hover:border-[#C7A77E] hover:bg-[#FAF8F4]"
                    aria-label="User menu"
                    aria-expanded={profileOpen}
                    aria-haspopup="true"
                    onClick={() => {
                      setProfileOpen((p) => !p);
                      setNotificationOpen(false);
                    }}
                  >
                    <div
                      style={monoFont}
                      className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#252A2D] text-[10px] font-bold text-[#F7F5EF] ring-1 ring-[#C7A77E]/40"
                      aria-hidden="true"
                    >
                      {getInitials(user.name)}
                    </div>
                    <span className="hidden max-w-[120px] truncate text-[13px] font-semibold text-[#252A2D] sm:block">
                      {user.name}
                    </span>
                    <ChevronDown
                      size={13}
                      className={cx(
                        "text-[#7E858A] transition-transform duration-300",
                        profileOpen && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </motion.button>

                  <AnimatePresence>
                    {profileOpen && (
                      <motion.div
                        {...dropdownMotion}
                        className="absolute right-0 top-[calc(100%+10px)] z-[1100] w-[min(290px,calc(100vw-2rem))] origin-top-right rounded-2xl border border-[#E8E7E1] bg-white p-2 shadow-[0_20px_48px_-14px_rgba(37,42,45,0.18)]"
                        role="menu"
                        aria-label="User menu"
                      >
                        <div className="flex items-center gap-3 rounded-xl border border-[#E8E7E1]/80 bg-[#FAF8F4] px-3 py-3">
                          <div
                            style={monoFont}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#252A2D] text-xs font-bold text-[#F7F5EF] ring-1 ring-[#C7A77E]/40"
                            aria-hidden="true"
                          >
                            {getInitials(user.name)}
                          </div>
                          <div className="flex min-w-0 flex-col">
                            <strong className="truncate text-sm font-semibold text-[#252A2D]">
                              {user.name}
                            </strong>
                            <span className="truncate text-xs text-[#5C6266]">
                              {user.email}
                            </span>
                          </div>
                        </div>
                        <div className="my-1.5 h-px bg-[#E8E7E1]" />
                        <Link
                          to={
                            isTeacher
                              ? "/teacher/settings"
                              : "/student/settings"
                          }
                          onClick={(e) =>
                            guardExamNavigation(
                              e,
                              isTeacher
                                ? "/teacher/settings"
                                : "/student/settings",
                            )
                          }
                          className={menuItem}
                          role="menuitem"
                        >
                          <UserRound
                            size={15}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          Profile Settings
                        </Link>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className={cx(
                            menuItem,
                            "text-[#B85038] hover:bg-[#FCEEEB] hover:text-[#943A26]",
                          )}
                          role="menuitem"
                        >
                          <LogOut
                            size={15}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          Logout
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="hidden rounded-full px-4 py-2 text-[13px] font-semibold text-[#5C6266] no-underline transition-colors hover:bg-[#EFECE4] hover:text-[#252A2D] sm:inline-flex"
                >
                  Sign in
                </Link>
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/register"
                    className="group inline-flex items-center gap-1.5 rounded-full bg-[#252A2D] px-4 py-2 text-[13px] font-semibold text-[#F7F5EF] no-underline shadow-[0_6px_18px_-6px_rgba(37,42,45,0.45)] transition-colors hover:bg-[#171A1C]"
                  >
                    <span>Get started</span>
                    <ArrowUpRight
                      size={14}
                      className="text-[#C7A77E] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </motion.div>
              </div>
            )}

            {/* Mobile hamburger */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              className={cx(iconBtn, "lg:hidden")}
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
            >
              {mobileOpen ? (
                <X size={17} strokeWidth={2.2} />
              ) : (
                <Menu size={17} strokeWidth={2.2} />
              )}
            </motion.button>
          </div>
        </div>

        {/* Warm editorial scroll progress hairline */}
        <motion.div
          style={{ scaleX: progress }}
          className={cx(
            "absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-gradient-to-r from-[#C7A77E] via-[#7896A8] to-[#9EADA0] transition-opacity duration-200",
            scrolled ? "opacity-100" : "opacity-0",
          )}
          aria-hidden="true"
        />
      </motion.header>

      {/* ===== Mobile slide-in panel ===== */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-backdrop"
            className="fixed inset-0 z-[1200] bg-[#252A2D]/30 backdrop-blur-sm lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}
        {mobileOpen && (
          <motion.aside
            key="mobile-menu"
            id="mobile-menu"
            className="fixed bottom-0 right-0 top-0 z-[1300] flex w-[min(320px,86vw)] flex-col border-l border-[#E8E7E1] bg-[#FAF8F4] p-5 font-sans text-[#252A2D] shadow-2xl lg:hidden"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            role="navigation"
            aria-label="Mobile navigation"
          >
            <div className="flex items-center justify-between pb-5">
              <div className="flex items-center gap-3 text-[#252A2D]">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C7A77E]/35 bg-[#252A2D] text-[#F7F5EF]"
                  aria-hidden="true"
                >
                  <ShieldCheck
                    size={17}
                    strokeWidth={2.1}
                    className="text-[#C7A77E]"
                  />
                </div>
                <div className="flex flex-col leading-none">
                  <strong
                    style={displayFont}
                    className="text-lg font-bold tracking-tight"
                  >
                    Veri<span className="text-[#A8875E]">ty</span>
                  </strong>
                  <span
                    style={monoFont}
                    className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#7E858A]"
                  >
                    {subtitle}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={iconBtn}
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>

            <motion.nav
              variants={drawerList}
              initial="closed"
              animate="open"
              className="flex flex-col gap-1.5"
              aria-label="Mobile primary navigation"
            >
              {links.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <motion.div key={item.path} variants={drawerItem}>
                    <Link
                      to={item.path}
                      onClick={(e) => {
                        guardExamNavigation(e, item.path);
                        handleHashClick(item.path);
                        if (!isExamInProgress()) setMobileOpen(false);
                      }}
                      className={cx(
                        "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold no-underline transition-colors",
                        active
                          ? "border-[#E8E7E1] bg-white text-[#252A2D] shadow-sm"
                          : "border-transparent text-[#5C6266] hover:bg-white/70 hover:text-[#252A2D]",
                      )}
                      aria-current={active ? "page" : undefined}
                    >
                      {Icon && (
                        <Icon
                          size={16}
                          strokeWidth={2}
                          className={active ? roleAccent.text : "text-[#7E858A]"}
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.label}</span>
                    </Link>
                  </motion.div>
                );
              })}
            </motion.nav>

            <div className="my-5 h-px bg-[#E8E7E1]" />

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#B85038]/25 bg-[#FCEEEB] px-4 py-3 text-sm font-semibold text-[#B85038] transition-colors hover:bg-[#F9DFD9]"
              >
                <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                <span>Logout</span>
              </button>
            ) : (
              <div className="flex flex-col gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-full border border-[#E8E7E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#252A2D] no-underline hover:bg-[#F7F5EF]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-full bg-[#252A2D] px-4 py-2.5 text-sm font-semibold text-[#F7F5EF] no-underline shadow-sm hover:bg-[#171A1C]"
                >
                  <span>Get started</span>
                  <ArrowUpRight size={14} className="text-[#C7A77E]" />
                </Link>
              </div>
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ===== Exam lock modals ===== */}
      <PremiumModal
        open={showExamLock}
        type="confirm"
        title="Exam in Progress"
        message="You have an unsubmitted exam. Go back and finish it, or abandon it if you no longer want to continue."
        confirmText="Go to Exam"
        cancelText="Abandon Exam"
        onConfirm={() => {
          setShowExamLock(false);
          try {
            const active = JSON.parse(
              sessionStorage.getItem("ai_proctoring_active_exam"),
            );
            if (active?.examId) {
              navigate(`/student/exam/${active.examId}`);
            }
          } catch {
            // stay put
          }
        }}
        onCancel={() => {
          setShowExamLock(false);
          setShowAbandonConfirm(true);
        }}
      />

      <PremiumModal
        open={showAbandonConfirm}
        type="error"
        title="Abandon this exam?"
        message="Your progress will be lost and this cannot be undone."
        confirmText="Yes, Abandon"
        cancelText="No, Go Back"
        onConfirm={() => {
          try {
            const active = JSON.parse(
              sessionStorage.getItem("ai_proctoring_active_exam"),
            );
            if (active?.examId) {
              sessionStorage.removeItem(
                `exam_answers_${active.examId}_${active.attemptId}`,
              );
              sessionStorage.removeItem(
                `exam_violations_${active.examId}_${active.attemptId}`,
              );
              emitExamSubmitted(active.examId, user?.id, user?.name);
            }
          } catch {
            // nothing saved
          }

          sessionStorage.removeItem("ai_proctoring_active_exam");
          window.dispatchEvent(new Event("ai-exam-state-change"));
          setShowAbandonConfirm(false);
        }}
        onCancel={() => setShowAbandonConfirm(false)}
      />
    </>
  );
};

export default Navbar;
