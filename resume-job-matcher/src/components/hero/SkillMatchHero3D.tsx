"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Cloud,
  Code2,
  Cpu,
  Database,
  Layers,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  DEFAULT_HERO_JOBS,
  DEFAULT_HERO_RESUME,
  type HeroSkillBadge,
  type SkillMatchHero3DProps,
} from "./types";

interface OrbitDescriptor {
  track: 0 | 1;
  phase: number;
  tiltDeg: number;
  speed: number;
  yOffset: number;
  staticAngleDeg: number;
}

const ORBIT_SLOTS: OrbitDescriptor[] = [
  { track: 0, phase: 0.15, tiltDeg: -17, speed: 0.25, yOffset: -20, staticAngleDeg: -26 },
  { track: 0, phase: 2.25, tiltDeg: -17, speed: 0.25, yOffset: -20, staticAngleDeg: 148 },
  { track: 0, phase: 4.35, tiltDeg: -17, speed: 0.25, yOffset: -20, staticAngleDeg: 212 },
  { track: 1, phase: 1.05, tiltDeg: 19, speed: -0.2, yOffset: 16, staticAngleDeg: 32 },
  { track: 1, phase: 3.15, tiltDeg: 19, speed: -0.2, yOffset: 16, staticAngleDeg: -146 },
  { track: 1, phase: 5.25, tiltDeg: 19, speed: -0.2, yOffset: 16, staticAngleDeg: 108 },
];

function getSkillIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes("ai") || lower.includes("data")) return Sparkles;
  if (lower.includes("backend")) return Database;
  if (lower.includes("cloud") || lower.includes("devops")) return Cloud;
  if (lower.includes("design") || lower.includes("product")) return Layers;
  if (lower.includes("system")) return Cpu;
  return Code2;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function subscribeReducedMotion(onStoreChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

export function SkillMatchHero3D({
  resume = DEFAULT_HERO_RESUME,
  jobMatches = DEFAULT_HERO_JOBS,
  highlightedSkill = null,
  onSelectSkill,
  onInspectJob,
  className = "",
}: SkillMatchHero3DProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cameraRigRef = useRef<HTMLDivElement | null>(null);
  const ambientOrbARef = useRef<HTMLDivElement | null>(null);
  const ambientOrbBRef = useRef<HTMLDivElement | null>(null);
  const floorShadowRef = useRef<HTMLDivElement | null>(null);
  const badgeRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [stageWidth, setStageWidth] = useState(560);
  const osReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
  const [userPaused, setUserPaused] = useState(false);
  const [hoveredSkillId, setHoveredSkillId] = useState<string | null>(null);
  const [activeJobIndex, setActiveJobIndex] = useState(0);
  const [isCardHovered, setIsCardHovered] = useState(false);
  const [inView, setInView] = useState(true);

  // Refs shared with rAF loop (zero React re-renders per frame)
  const pointerTargetRef = useRef({ rx: 0, ry: 0 });
  const pointerCurrentRef = useRef({ rx: 0, ry: 0 });
  const orbitTimeRef = useRef(0);
  const orbitSpeedFactorRef = useRef(1);
  const isHoveringBadgeRef = useRef(false);

  const effectiveReducedMotion = osReducedMotion || userPaused;
  const motionActive = !effectiveReducedMotion && inView;

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const orbitSkills: HeroSkillBadge[] = useMemo(() => {
    const source = resume.skills.length > 0 ? resume.skills : DEFAULT_HERO_RESUME.skills;
    return source.slice(0, 6);
  }, [resume.skills]);

  const topJobs = useMemo(
    () => (jobMatches.length > 0 ? jobMatches.slice(0, 3) : DEFAULT_HERO_JOBS),
    [jobMatches]
  );

  const safeJobIndex = activeJobIndex % topJobs.length;
  const activeJob = topJobs[safeJobIndex] ?? DEFAULT_HERO_JOBS[0];

  const activeSkillBadge = useMemo(() => {
    if (hoveredSkillId) {
      return orbitSkills.find((s) => s.id === hoveredSkillId) ?? null;
    }
    if (highlightedSkill) {
      return (
        orbitSkills.find(
          (s) => s.name.toLowerCase() === highlightedSkill.toLowerCase()
        ) ?? null
      );
    }
    return null;
  }, [hoveredSkillId, highlightedSkill, orbitSkills]);

  // Track responsive stage width so orbits fit cleanly on mobile & desktop
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 0) {
        setStageWidth(width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Gently auto-cycle top job matches unless hovered or reduced-motion
  useEffect(() => {
    if (!motionActive || isCardHovered || topJobs.length <= 1) return;
    const interval = window.setInterval(() => {
      setActiveJobIndex((prev) => (prev + 1) % topJobs.length);
    }, 6800);
    return () => window.clearInterval(interval);
  }, [motionActive, isCardHovered, topJobs.length]);

  useEffect(() => {
    isHoveringBadgeRef.current = hoveredSkillId !== null;
  }, [hoveredSkillId]);

  // Core 60fps spring-damped parallax & 3D orbital projection engine
  useEffect(() => {
    const isCompact = stageWidth < 460;
    const rxOuter = isCompact
      ? Math.max(118, Math.min(168, stageWidth * 0.37))
      : Math.min(238, stageWidth * 0.41);
    const ryOuter = isCompact ? 76 : 114;
    const rxInner = isCompact
      ? Math.max(102, Math.min(144, stageWidth * 0.32))
      : Math.min(194, stageWidth * 0.34);
    const ryInner = isCompact ? 62 : 90;

    const applyBadgePositions = (elapsedSec: number, staticMode: boolean) => {
      orbitSkills.forEach((_, idx) => {
        const node = badgeRefs.current[idx];
        const slot = ORBIT_SLOTS[idx % ORBIT_SLOTS.length];
        if (!node || !slot) return;

        const rx = slot.track === 0 ? rxOuter : rxInner;
        const ry = slot.track === 0 ? ryOuter : ryInner;
        const angle = staticMode
          ? (slot.staticAngleDeg * Math.PI) / 180
          : slot.phase + elapsedSec * slot.speed;

        const rawX = Math.cos(angle) * rx;
        const rawY = Math.sin(angle) * ry * 0.62;
        const z = staticMode ? 0.45 : Math.sin(angle); // -1 back -> +1 front

        const tiltRad = (slot.tiltDeg * Math.PI) / 180;
        const cosT = Math.cos(tiltRad);
        const sinT = Math.sin(tiltRad);

        const x = rawX * cosT - rawY * sinT;
        const y = rawX * sinT + rawY * cosT + (isCompact ? slot.yOffset * 0.65 : slot.yOffset);
        const depthZ = z * (isCompact ? 34 : 56);
        const scale = staticMode ? (isCompact ? 0.88 : 0.96) : (isCompact ? 0.78 : 0.84) + (z + 1) * 0.12;
        const opacity = staticMode ? 0.98 : 0.56 + (z + 1) * 0.22;

        node.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), ${depthZ.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        node.style.opacity = opacity.toFixed(3);
        node.style.zIndex = z >= -0.08 ? "34" : "8";
      });
    };

    if (!motionActive) {
      // Static balanced 3D posture when reduced motion is enabled
      if (cameraRigRef.current) {
        cameraRigRef.current.style.transform = "rotateX(3deg) rotateY(-5deg)";
      }
      if (stageRef.current) {
        stageRef.current.style.setProperty("--glare-x", "36%");
        stageRef.current.style.setProperty("--glare-y", "28%");
      }
      applyBadgePositions(0, true);
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      // Smoothly decelerate orbit while inspecting a skill badge
      const targetSpeed = isHoveringBadgeRef.current ? 0.14 : 1;
      orbitSpeedFactorRef.current += (targetSpeed - orbitSpeedFactorRef.current) * 0.08;
      orbitTimeRef.current += dt * orbitSpeedFactorRef.current;

      // Smooth spring interpolation for mouse parallax
      const cur = pointerCurrentRef.current;
      const tgt = pointerTargetRef.current;
      cur.rx += (tgt.rx - cur.rx) * 0.075;
      cur.ry += (tgt.ry - cur.ry) * 0.075;

      // Subtle continuous breathing rotation layered under pointer parallax
      const autoYaw = Math.sin(orbitTimeRef.current * 0.42) * 2.4;
      const autoPitch = Math.cos(orbitTimeRef.current * 0.35) * 1.6;
      const finalRx = cur.rx + autoPitch;
      const finalRy = cur.ry + autoYaw;

      if (cameraRigRef.current) {
        cameraRigRef.current.style.transform = `rotateX(${finalRx.toFixed(2)}deg) rotateY(${finalRy.toFixed(2)}deg)`;
      }

      if (stageRef.current) {
        const glareX = 48 + finalRy * 3.1;
        const glareY = 36 - finalRx * 3.4;
        stageRef.current.style.setProperty("--glare-x", `${glareX.toFixed(1)}%`);
        stageRef.current.style.setProperty("--glare-y", `${glareY.toFixed(1)}%`);
      }

      if (ambientOrbARef.current) {
        ambientOrbARef.current.style.transform = `translate3d(${(-cur.ry * 2.1).toFixed(1)}px, ${(cur.rx * 1.8).toFixed(1)}px, 0)`;
      }
      if (ambientOrbBRef.current) {
        ambientOrbBRef.current.style.transform = `translate3d(${(cur.ry * 1.6).toFixed(1)}px, ${(-cur.rx * 1.5).toFixed(1)}px, 0)`;
      }
      if (floorShadowRef.current) {
        floorShadowRef.current.style.marginLeft = `${(-cur.ry * 1.6).toFixed(1)}px`;
      }

      applyBadgePositions(orbitTimeRef.current, false);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [motionActive, orbitSkills, stageWidth]);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (effectiveReducedMotion || event.pointerType === "touch") return;
      const rect = event.currentTarget.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2; // -1 to 1
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerTargetRef.current = {
        rx: -ny * 8.5,
        ry: nx * 11,
      };
    },
    [effectiveReducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current = { rx: 0, ry: 0 };
  }, []);

  // SVG Match Ring geometry
  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (Math.min(100, Math.max(0, activeJob.matchScore)) / 100) * ringCircumference;

  return (
    <div
      ref={stageRef}
      data-reduced-motion={!motionActive ? "true" : "false"}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Interactive 3D SkillMatch career scene featuring a floating resume document, orbiting skill badges, and a glowing job-match card"
      className={`sm-hero-perspective relative mx-auto flex min-h-[500px] w-full max-w-[640px] select-none items-center justify-center overflow-visible pt-6 pb-14 sm:min-h-[540px] sm:py-8 lg:min-h-[580px] ${className}`}
      style={
        {
          "--glare-x": "44%",
          "--glare-y": "30%",
        } as React.CSSProperties
      }
    >
      {/* ====================================================================
          Soft Volumetric Studio Lighting Orbs (Accent-Driven)
         ==================================================================== */}
      <div
        ref={ambientOrbARef}
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-1/2 -z-10 h-[310px] w-[310px] -translate-x-1/2 rounded-full blur-[78px] sm:h-[380px] sm:w-[380px]"
        style={{
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--accent-main) 34%, transparent) 0%, color-mix(in srgb, var(--accent-soft) 14%, transparent) 48%, transparent 74%)",
        }}
      />
      <div
        ref={ambientOrbBRef}
        aria-hidden="true"
        className="pointer-events-none absolute right-4 bottom-8 -z-10 h-[220px] w-[220px] rounded-full blur-[68px] sm:h-[260px] sm:w-[260px]"
        style={{
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--accent-soft) 32%, transparent) 0%, transparent 72%)",
        }}
      />

      {/* ====================================================================
          Realistic Breathing Floor Shadow Under Floating 3D Resume
         ==================================================================== */}
      <div
        ref={floorShadowRef}
        aria-hidden="true"
        className="sm-anim-shadow pointer-events-none absolute bottom-5 left-1/2 h-9 w-[230px] rounded-[100%] blur-xl sm:bottom-7 sm:h-11 sm:w-[310px]"
        style={{
          background:
            "radial-gradient(ellipse at center, var(--shadow-deep) 0%, color-mix(in srgb, var(--accent-main) 20%, transparent) 52%, transparent 78%)",
        }}
      />

      {/* ====================================================================
          3D Camera Rig (Spring-Damped Parallax + Preserve-3D Hierarchy)
         ==================================================================== */}
      <div
        ref={cameraRigRef}
        className="sm-preserve-3d relative flex h-[430px] w-full items-center justify-center sm:h-[500px]"
      >
        {/* ------------------------------------------------------------------
            Layer 0: Tilted 3D Luminous Orbital Track Rings (SVG)
           ------------------------------------------------------------------ */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 460"
          className="pointer-events-none absolute inset-0 z-[5] h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="smOrbitGradA" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-main)" stopOpacity="0.45" />
              <stop offset="50%" stopColor="var(--accent-soft)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--accent-main)" stopOpacity="0.4" />
            </linearGradient>
            <linearGradient id="smOrbitGradB" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-soft)" stopOpacity="0.4" />
              <stop offset="50%" stopColor="var(--accent-main)" stopOpacity="0.14" />
              <stop offset="100%" stopColor="var(--accent-soft)" stopOpacity="0.35" />
            </linearGradient>
          </defs>

          {/* Outer Orbital Track */}
          <g transform="translate(300 212) rotate(-17)">
            <ellipse
              cx="0"
              cy="0"
              rx="238"
              ry="72"
              fill="none"
              stroke="url(#smOrbitGradA)"
              strokeWidth="1.25"
            />
            <ellipse
              cx="0"
              cy="0"
              rx="238"
              ry="72"
              fill="none"
              stroke="var(--accent-soft)"
              strokeOpacity="0.38"
              strokeWidth="1.5"
              strokeDasharray="6 24"
              className="sm-anim-ring-dash"
            />
          </g>

          {/* Inner Counter-Tilted Orbital Track */}
          <g transform="translate(300 244) rotate(19)">
            <ellipse
              cx="0"
              cy="0"
              rx="194"
              ry="56"
              fill="none"
              stroke="url(#smOrbitGradB)"
              strokeWidth="1.15"
            />
            <ellipse
              cx="0"
              cy="0"
              rx="194"
              ry="56"
              fill="none"
              stroke="var(--accent-main)"
              strokeOpacity="0.32"
              strokeWidth="1.25"
              strokeDasharray="4 26"
              className="sm-anim-ring-dash"
            />
          </g>
        </svg>

        {/* ------------------------------------------------------------------
            Layer 1: True 3D Orbiting Skill Badges (Pass Behind & In Front!)
           ------------------------------------------------------------------ */}
        {orbitSkills.map((skill, index) => {
          const Icon = getSkillIcon(skill.category);
          const isHighlighted =
            hoveredSkillId === skill.id ||
            (highlightedSkill !== null &&
              highlightedSkill.toLowerCase() === skill.name.toLowerCase());

          return (
            <button
              key={skill.id}
              ref={(el) => {
                badgeRefs.current[index] = el;
              }}
              type="button"
              onMouseEnter={() => setHoveredSkillId(skill.id)}
              onMouseLeave={() => setHoveredSkillId(null)}
              onFocus={() => setHoveredSkillId(skill.id)}
              onBlur={() => setHoveredSkillId(null)}
              onClick={() => onSelectSkill?.(skill.name)}
              aria-label={`Inspect ${skill.name} skill (${skill.level}% proficiency, ${skill.matchImpact})`}
              className="group absolute top-1/2 left-1/2 flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-left transition-[box-shadow,border-color,background-color] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-main)] sm:px-3.5 sm:py-2"
              style={{
                background: isHighlighted
                  ? "var(--surface-card-strong)"
                  : "var(--surface-glass)",
                backdropFilter: "blur(16px) saturate(165%)",
                WebkitBackdropFilter: "blur(16px) saturate(165%)",
                border: isHighlighted
                  ? "1px solid var(--accent-main)"
                  : "1px solid var(--border-glass)",
                boxShadow: isHighlighted
                  ? "0 0 0 3px color-mix(in srgb, var(--accent-main) 20%, transparent), 0 14px 28px -8px var(--shadow-deep)"
                  : "inset 0 1px 0 0 var(--border-specular), 0 12px 26px -10px var(--shadow-ambient)",
                willChange: "transform, opacity",
              }}
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: isHighlighted
                    ? "var(--accent-main)"
                    : "var(--accent-tint)",
                  color: isHighlighted ? "#ffffff" : "var(--accent-dark-ink)",
                }}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="whitespace-nowrap text-xs font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[13px]">
                {skill.name}
              </span>
              <span
                className="hidden rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums sm:inline-flex"
                style={{
                  background: "var(--accent-tint)",
                  color: "var(--accent-dark-ink)",
                }}
              >
                {skill.level}%
              </span>
            </button>
          );
        })}

        {/* ------------------------------------------------------------------
            Layer 2: Floating 3D Multi-Sheet Resume Document (Centerpiece)
           ------------------------------------------------------------------ */}
        <div
          className="sm-preserve-3d sm-anim-resume relative z-[20] w-[262px] sm:w-[306px]"
        >
          {/* Back Paper Layer (Depth Extrusion -24px) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[26px]"
            style={{
              transform: "translate3d(11px, 13px, -24px)",
              background: "var(--surface-paper-layer)",
              border: "1px solid var(--border-glass)",
              boxShadow: "0 30px 60px -18px var(--shadow-deep)",
              opacity: 0.65,
            }}
          />

          {/* Mid Paper Layer (Depth Extrusion -12px) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[26px]"
            style={{
              transform: "translate3d(5px, 6px, -12px)",
              background: "var(--surface-paper-layer)",
              border: "1px solid var(--border-glass)",
              opacity: 0.85,
            }}
          />

          {/* Main Frosted-Glass 3D Resume Sheet */}
          <article
            className="sm-preserve-3d relative overflow-hidden rounded-[26px] p-5 sm:p-6"
            style={{
              background: "var(--surface-paper)",
              backdropFilter: "blur(22px) saturate(170%)",
              WebkitBackdropFilter: "blur(22px) saturate(170%)",
              border: "1px solid var(--border-glass)",
              boxShadow:
                "inset 0 1px 0 0 var(--border-specular), inset 1px 0 0 0 var(--border-specular), 0 28px 58px -18px var(--shadow-deep)",
            }}
          >
            {/* Dynamic Pointer-Following Specular Glare Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[26px] opacity-80"
              style={{
                background:
                  "radial-gradient(circle 220px at var(--glare-x) var(--glare-y), color-mix(in srgb, var(--accent-soft) 18%, rgba(255,255,255,0.22)), transparent 70%)",
              }}
            />

            {/* Animated AI Skill Scan Laser Sweep */}
            <div
              aria-hidden="true"
              className="sm-anim-scan pointer-events-none absolute inset-x-0 top-0 z-10 h-14"
              style={{
                background:
                  "linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--accent-soft) 18%, transparent) 68%, color-mix(in srgb, var(--accent-main) 48%, transparent) 97%, transparent 100%)",
                borderBottom:
                  "1.5px solid color-mix(in srgb, var(--accent-main) 65%, transparent)",
              }}
            />

            {/* Resume Header */}
            <div
              className="relative z-10 flex items-start justify-between gap-3"
              style={{ transform: "translateZ(14px)" }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold tracking-tight text-white shadow-md"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--accent-main) 0%, var(--accent-soft) 100%)",
                  }}
                >
                  {getInitials(resume.fullName)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-sm font-bold tracking-tight text-[var(--ink-primary)] sm:text-[15px]">
                      {resume.fullName}
                    </h3>
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: "var(--accent-main)" }}
                    />
                  </div>
                  <p className="truncate text-[11px] font-medium text-[var(--ink-secondary)]">
                    {resume.title}
                  </p>
                  <p className="truncate text-[10px] text-[var(--ink-muted)]">
                    {resume.location}
                  </p>
                </div>
              </div>
            </div>

            {/* Executive Summary Strip */}
            <p className="relative z-10 mt-3.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
              {resume.summary}
            </p>

            {/* Verified Skills Matrix (Syncs Live With Orbiting Badges!) */}
            <div className="relative z-10 mt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--ink-muted)]">
                  Verified Skill Signal
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    background: "var(--accent-tint)",
                    color: "var(--accent-dark-ink)",
                  }}
                >
                  {resume.skills.length} Analyzed
                </span>
              </div>

              <div className="space-y-2">
                {orbitSkills.slice(0, 4).map((skill) => {
                  const isFocused =
                    activeSkillBadge?.name.toLowerCase() === skill.name.toLowerCase();
                  return (
                    <div
                      key={skill.id}
                      onMouseEnter={() => setHoveredSkillId(skill.id)}
                      onMouseLeave={() => setHoveredSkillId(null)}
                      className="rounded-xl px-2.5 py-1.5 transition-all duration-200"
                      style={{
                        background: isFocused
                          ? "var(--accent-tint)"
                          : "color-mix(in srgb, var(--bg-subtle) 62%, transparent)",
                        border: isFocused
                          ? "1px solid color-mix(in srgb, var(--accent-main) 45%, transparent)"
                          : "1px solid transparent",
                      }}
                    >
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span
                          className="font-semibold"
                          style={{
                            color: isFocused
                              ? "var(--accent-dark-ink)"
                              : "var(--ink-primary)",
                          }}
                        >
                          {skill.name}
                        </span>
                        <span
                          className="font-mono text-[10px] font-semibold tabular-nums"
                          style={{
                            color: isFocused
                              ? "var(--accent-main)"
                              : "var(--ink-muted)",
                          }}
                        >
                          {skill.level}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${skill.level}%`,
                            background:
                              "linear-gradient(90deg, var(--accent-main), var(--accent-soft))",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Experience Preview */}
            <div className="relative z-10 mt-4 border-t border-[var(--border-glass)] pt-3">
              <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--ink-muted)]">
                Recent Impact
              </span>
              <div className="mt-2 space-y-2">
                {resume.experiences.slice(0, 2).map((exp, idx) => (
                  <div key={`${exp.company}-${idx}`} className="flex items-start gap-2">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: "var(--accent-main)" }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-[var(--ink-primary)]">
                        {exp.role}{" "}
                        <span className="font-normal text-[var(--ink-muted)]">
                          · {exp.company}
                        </span>
                      </p>
                      <p className="line-clamp-1 text-[10px] text-[var(--ink-secondary)]">
                        {exp.highlight}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </article>
        </div>

        {/* ------------------------------------------------------------------
            Layer 3: Top-Left Elevated ATS Telemetry Satellite Pill
           ------------------------------------------------------------------ */}
        <div
          className="sm-anim-telemetry sm-glass-strong absolute top-3 left-1 z-[38] flex items-center gap-2.5 rounded-2xl px-3 py-2 sm:top-5 sm:left-4 sm:px-3.5 sm:py-2.5"
          style={{
            borderColor:
              "color-mix(in srgb, var(--accent-main) 26%, var(--border-glass))",
          }}
        >
          <div
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{
              background: "var(--accent-tint)",
              color: "var(--accent-dark-ink)",
            }}
          >
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-wider uppercase text-[var(--ink-muted)]">
              ATS Readiness
            </p>
            <p className="text-xs font-bold tabular-nums text-[var(--ink-primary)] sm:text-sm">
              {resume.atsScore}/100{" "}
              <span
                className="text-[11px] font-semibold"
                style={{ color: "var(--accent-main)" }}
              >
                Optimal
              </span>
            </p>
          </div>
        </div>

        {/* ------------------------------------------------------------------
            Layer 4: Glowing Job-Match Card (Elevated Foreground Satellite)
           ------------------------------------------------------------------ */}
        <div
          onMouseEnter={() => setIsCardHovered(true)}
          onMouseLeave={() => setIsCardHovered(false)}
          className="sm-anim-match-card absolute right-1 bottom-7 z-[44] w-[238px] sm:right-2 sm:bottom-5 sm:w-[274px]"
        >
          {/* Breathing Volumetric Accent Glow Halo */}
          <div
            aria-hidden="true"
            className="sm-anim-glow pointer-events-none absolute -inset-2.5 -z-10 rounded-[28px] blur-2xl"
            style={{
              background:
                "linear-gradient(135deg, color-mix(in srgb, var(--accent-main) 52%, transparent), color-mix(in srgb, var(--accent-soft) 42%, transparent))",
            }}
          />

          {/* Glowing Glassmorphic Job-Match Surface */}
          <div
            className="relative overflow-hidden rounded-[22px] p-3.5 sm:p-4"
            style={{
              background: "var(--surface-card-strong)",
              backdropFilter: "blur(24px) saturate(185%)",
              WebkitBackdropFilter: "blur(24px) saturate(185%)",
              border:
                "1px solid color-mix(in srgb, var(--accent-main) 44%, var(--border-glass))",
              boxShadow:
                "inset 0 1px 0 0 var(--border-specular), 0 0 28px -6px color-mix(in srgb, var(--accent-main) 38%, transparent), 0 24px 48px -14px var(--shadow-deep)",
            }}
          >
            {/* Top Status Row */}
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase"
                style={{
                  background: "var(--accent-tint)",
                  color: "var(--accent-dark-ink)",
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: "var(--accent-main)" }}
                />
                Top Job Match
              </span>
              <span className="text-[11px] font-semibold tabular-nums text-[var(--ink-secondary)]">
                {activeJob.salaryRange}
              </span>
            </div>

            {/* Job Title + Animated Circular Match Ring */}
            <div className="mt-2.5 flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold tracking-tight text-[var(--ink-primary)] sm:text-[13px]">
                  {activeJob.title}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-bold text-white"
                    style={{ background: "var(--accent-main)" }}
                  >
                    {activeJob.companyMonogram}
                  </span>
                  <span className="truncate text-[11px] font-medium text-[var(--ink-secondary)]">
                    {activeJob.company} · {activeJob.workMode}
                  </span>
                </div>
              </div>

              {/* Circular Match Percentage Gauge */}
              <div className="relative flex h-13 w-13 shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 52 52"
                  className="h-13 w-13 -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="26"
                    cy="26"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--border-glass)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="26"
                    cy="26"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--accent-main)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-700 ease-out"
                  />
                </svg>
                <span className="absolute text-xs font-extrabold tabular-nums text-[var(--ink-primary)]">
                  {activeJob.matchScore}%
                </span>
              </div>
            </div>

            {/* Matched Skills Pills */}
            <div className="mt-2.5 flex flex-wrap gap-1">
              {activeJob.matchedSkills.slice(0, 3).map((skillName) => (
                <span
                  key={skillName}
                  className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                  style={{
                    background: "var(--accent-tint)",
                    color: "var(--accent-dark-ink)",
                  }}
                >
                  {skillName}
                </span>
              ))}
            </div>

            {/* Interactive Switcher & Action */}
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-glass)] pt-2.5">
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Switch matched job preview">
                {topJobs.map((job, idx) => {
                  const selected = idx === safeJobIndex;
                  return (
                    <button
                      key={job.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`Preview match ${idx + 1}: ${job.title}`}
                      onClick={() => setActiveJobIndex(idx)}
                      className="h-1.5 cursor-pointer rounded-full transition-all duration-300"
                      style={{
                        width: selected ? "18px" : "6px",
                        background: selected
                          ? "var(--accent-main)"
                          : "var(--border-glass)",
                      }}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onInspectJob?.(activeJob.id)}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold transition-opacity hover:opacity-80 focus:outline-none focus-visible:underline"
                style={{ color: "var(--accent-main)" }}
              >
                Explore jobs
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          Floating Live Skill Impact Toast + Accessible Motion Pause HUD
         ==================================================================== */}
      <div className="absolute bottom-0 left-1 z-[48] flex items-center gap-2 sm:left-3">
        <button
          type="button"
          disabled={osReducedMotion}
          onClick={() => setUserPaused((p) => !p)}
          aria-pressed={effectiveReducedMotion}
          title={
            osReducedMotion
              ? "Reduced motion enabled by system preference"
              : userPaused
                ? "Resume 3D animation"
                : "Pause 3D animation"
          }
          className="sm-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-main)]"
        >
          {effectiveReducedMotion ? (
            <>
              <Play className="h-3 w-3" style={{ color: "var(--accent-main)" }} />
              <span>{osReducedMotion ? "Reduced Motion" : "Resume 3D"}</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3" style={{ color: "var(--accent-main)" }} />
              <span>Pause 3D</span>
            </>
          )}
        </button>

        {activeSkillBadge && (
          <div
            className="sm-glass hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex"
            style={{ color: "var(--accent-dark-ink)", background: "var(--accent-tint)" }}
          >
            <Sparkles className="h-3 w-3" style={{ color: "var(--accent-main)" }} />
            <span>
              {activeSkillBadge.name} · {activeSkillBadge.matchImpact}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default SkillMatchHero3D;
