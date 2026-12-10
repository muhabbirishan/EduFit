"use client";

import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import {
  AlertCircle,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Radio,
  X,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

export type IslandNotificationType = "success" | "error" | "info" | "live";
export type IslandRoleVariant = "guru" | "admin";

export interface IslandNotification {
  id: number;
  message: string;
  subtitle?: string;
  type: IslandNotificationType;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
}

export interface IslandTriggerOptions {
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
}

interface DynamicIslandContextValue {
  alert: IslandNotification | null;
  triggerDynamicIsland: (
    message: string,
    subtitle?: string,
    type?: IslandNotificationType,
    options?: IslandTriggerOptions
  ) => void;
  dismissDynamicIsland: () => void;
}

const DynamicIslandContext = createContext<DynamicIslandContextValue | null>(
  null
);

const NOTCH_SPRING = {
  type: "spring" as const,
  stiffness: 410,
  damping: 33,
  mass: 0.82,
};

const NOTCH_FILL = "#07080a";

/**
 * Lengkungan cekung keluar (inverted outer concave fillet) di sudut kiri/kanan atas
 * agar bodi notch menyatu organik dengan tepi atas layar (top: 0).
 */
function ConcaveCornerEar({ side }: { side: "left" | "right" }) {
  const isLeft = side === "left";
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute top-0 ${
        isLeft ? "right-[calc(100%-1px)]" : "left-[calc(100%-1px)] scale-x-[-1]"
      }`}
    >
      <path d="M 22 0 L 0 0 A 21 21 0 0 1 21 21 L 22 21 Z" fill={NOTCH_FILL} />
    </svg>
  );
}

export function useDynamicIsland(defaultDurationMs: number = 4200) {
  const [islandAlert, setIslandAlert] = useState<IslandNotification | null>(
    null
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remainingRef = useRef<number>(defaultDurationMs);
  const startedAtRef = useRef<number>(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissDynamicIsland = useCallback(() => {
    clearTimer();
    setIslandAlert(null);
  }, [clearTimer]);

  const scheduleDismiss = useCallback(
    (ms: number) => {
      clearTimer();
      const safeMs = Math.max(400, ms);
      remainingRef.current = safeMs;
      startedAtRef.current = Date.now();
      timerRef.current = setTimeout(() => {
        setIslandAlert(null);
        timerRef.current = null;
      }, safeMs);
    },
    [clearTimer]
  );

  const pauseDynamicIsland = useCallback(() => {
    if (!timerRef.current) return;
    const elapsed = Date.now() - startedAtRef.current;
    remainingRef.current = Math.max(400, remainingRef.current - elapsed);
    clearTimer();
  }, [clearTimer]);

  const resumeDynamicIsland = useCallback(
    (overrideMs?: number) => {
      scheduleDismiss(overrideMs ?? remainingRef.current);
    },
    [scheduleDismiss]
  );

  const triggerDynamicIsland = useCallback(
    (
      message: string,
      subtitle?: string,
      type: IslandNotificationType = "info",
      options?: IslandTriggerOptions
    ) => {
      const duration = options?.durationMs ?? defaultDurationMs;
      setIslandAlert({
        id: Date.now() + Math.floor(Math.random() * 1000),
        message,
        subtitle,
        type,
        durationMs: duration,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      });
      scheduleDismiss(duration);
    },
    [defaultDurationMs, scheduleDismiss]
  );

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  return {
    islandAlert,
    triggerDynamicIsland,
    dismissDynamicIsland,
    pauseDynamicIsland,
    resumeDynamicIsland,
  };
}

export function DynamicIslandProvider({
  children,
  role = "admin",
  durationMs = 4200,
}: {
  children: ReactNode;
  role?: IslandRoleVariant;
  durationMs?: number;
}) {
  const {
    islandAlert,
    triggerDynamicIsland,
    dismissDynamicIsland,
    pauseDynamicIsland,
    resumeDynamicIsland,
  } = useDynamicIsland(durationMs);

  return (
    <DynamicIslandContext.Provider
      value={{
        alert: islandAlert,
        triggerDynamicIsland,
        dismissDynamicIsland,
      }}
    >
      {children}
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        onPause={pauseDynamicIsland}
        onResume={resumeDynamicIsland}
        role={role}
      />
    </DynamicIslandContext.Provider>
  );
}

export function useGlobalDynamicIsland(): DynamicIslandContextValue {
  const ctx = useContext(DynamicIslandContext);
  if (!ctx) {
    throw new Error(
      "useGlobalDynamicIsland harus digunakan di dalam DynamicIslandProvider."
    );
  }
  return ctx;
}

export default function DynamicIsland({
  alert,
  onDismiss,
  onPause,
  onResume,
  role = "admin",
}: {
  alert: IslandNotification | null;
  onDismiss: () => void;
  onPause?: () => void;
  onResume?: (overrideMs?: number) => void;
  role?: IslandRoleVariant;
}) {
  const [mounted, setMounted] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [progressPct, setProgressPct] = useState(100);

  const rafRef = useRef<number | null>(null);
  const remainingMsRef = useRef<number>(4200);
  const totalMsRef = useRef<number>(4200);
  const lastFrameRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset progress saat notifikasi baru masuk (morph in-place di bibir atas)
  useEffect(() => {
    if (!alert) {
      setIsExpanded(false);
      setIsHovered(false);
      setProgressPct(100);
      return;
    }
    const dur = alert.durationMs ?? 4200;
    totalMsRef.current = dur;
    remainingMsRef.current = dur;
    setIsExpanded(false);
    setProgressPct(100);
  }, [alert?.id, alert?.durationMs]);

  // Countdown progress bar (pause otomatis saat hover atau saat laci dibuka)
  useEffect(() => {
    if (!alert) return;

    const tick = (now: number) => {
      if (lastFrameRef.current === 0) {
        lastFrameRef.current = now;
      }
      const delta = now - lastFrameRef.current;
      lastFrameRef.current = now;

      if (!isHovered && !isExpanded) {
        remainingMsRef.current = Math.max(0, remainingMsRef.current - delta);
        const pct = Math.max(
          0,
          Math.min(100, (remainingMsRef.current / totalMsRef.current) * 100)
        );
        setProgressPct(pct);
      }

      if (remainingMsRef.current > 0) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    lastFrameRef.current = 0;
    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [alert?.id, isHovered, isExpanded]);

  // Tutup dengan tombol Escape
  useEffect(() => {
    if (!alert) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [alert, onDismiss]);

  if (!mounted || typeof document === "undefined") return null;

  const isAdmin = role === "admin";
  const hasSubtitle = Boolean(alert?.subtitle && alert.subtitle.trim().length > 0);
  const hasDetail = Boolean(hasSubtitle || alert?.onAction);

  const tone = (() => {
    if (alert?.type === "success") {
      return {
        label: "Berhasil",
        accentColor: "#34D399",
        rimColor: "rgba(52, 211, 153, 0.36)",
        iconBg: "rgba(16, 185, 129, 0.2)",
        barColor: "#34D399",
      };
    }
    if (alert?.type === "error") {
      return {
        label: "Perhatian",
        accentColor: "#FB7185",
        rimColor: "rgba(244, 63, 94, 0.42)",
        iconBg: "rgba(244, 63, 94, 0.22)",
        barColor: "#FB7185",
      };
    }
    if (alert?.type === "live") {
      return {
        label: "Studio Live",
        accentColor: "#FB923C",
        rimColor: "rgba(251, 146, 60, 0.42)",
        iconBg: "rgba(234, 88, 12, 0.24)",
        barColor: "#FB923C",
      };
    }
    return isAdmin
      ? {
          label: "Portal Pengelola",
          accentColor: "#45CDFC",
          rimColor: "rgba(69, 205, 252, 0.36)",
          iconBg: "rgba(35, 134, 234, 0.22)",
          barColor: "#45CDFC",
        }
      : {
          label: "Portal Guru",
          accentColor: "#FB923C",
          rimColor: "rgba(251, 146, 60, 0.38)",
          iconBg: "rgba(234, 88, 12, 0.22)",
          barColor: "#FB923C",
        };
  })();

  const toggleExpand = (nextState?: boolean) => {
    if (!hasDetail) {
      onDismiss();
      return;
    }
    const targetExpanded =
      typeof nextState === "boolean" ? nextState : !isExpanded;
    setIsExpanded(targetExpanded);

    if (targetExpanded) {
      onPause?.();
    } else {
      const resumeMs = 2400;
      totalMsRef.current = resumeMs;
      remainingMsRef.current = resumeMs;
      setProgressPct(100);
      onResume?.(resumeMs);
    }
  };

  const handleNotchClick = () => {
    if (isDraggingRef.current) return;
    toggleExpand();
  };

  const handleDragStart = () => {
    isDraggingRef.current = true;
    onPause?.();
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    window.setTimeout(() => {
      isDraggingRef.current = false;
    }, 60);

    // Geser ke atas -> tutup notch
    if (info.offset.y < -22 || info.velocity.y < -240) {
      onDismiss();
      return;
    }

    // Tarik ke bawah -> buka laci detail
    if (!isExpanded && hasDetail && (info.offset.y > 14 || info.velocity.y > 200)) {
      toggleExpand(true);
      return;
    }

    if (!isExpanded && !isHovered) {
      onResume?.(remainingMsRef.current);
    }
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    onPause?.();
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (!isExpanded) {
      onResume?.(remainingMsRef.current);
    }
  };

  const renderIcon = (size: number) => {
    if (alert?.type === "success") return <Check size={size} strokeWidth={2.6} />;
    if (alert?.type === "error") {
      return <AlertCircle size={size} strokeWidth={2.2} />;
    }
    if (alert?.type === "live") return <Radio size={size} strokeWidth={2.2} />;
    return <Bell size={size} strokeWidth={2.1} />;
  };

  return createPortal(
    <AnimatePresence>
      {alert && (
        <div
          className="fixed top-0 left-0 right-0 z-[9999] flex justify-center pointer-events-none px-6"
          role="status"
          aria-live="polite"
        >
          {/* Wrapper Siluet Terpadu: Drop-shadow membungkus Notch + 2 Kuping Cekung tanpa celah */}
          <motion.div
            key="edufit-top-docked-notch"
            layout
            drag="y"
            dragConstraints={{ top: -72, bottom: 18 }}
            dragElastic={{ top: 0.22, bottom: 0.14 }}
            dragSnapToOrigin
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            initial={{
              opacity: 0,
              y: -76,
              scaleX: 0.78,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scaleX: 1,
            }}
            exit={{
              opacity: 0,
              y: -76,
              scaleX: 0.82,
              transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
            }}
            transition={NOTCH_SPRING}
            onClick={handleNotchClick}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{
              transformOrigin: "top center",
              filter: `drop-shadow(0 1px 0 ${tone.rimColor}) drop-shadow(0 16px 32px rgba(0, 0, 0, 0.52))`,
            }}
            className={`pointer-events-auto relative cursor-pointer select-none ${
              isExpanded
                ? "w-[calc(100vw-48px)] max-w-[560px]"
                : "w-auto min-w-[260px] sm:min-w-[380px] max-w-[min(calc(100vw-48px),540px)]"
            }`}
          >
            {/* Lengkungan Cekung Keluar Sisi Kiri & Kanan Atas */}
            <ConcaveCornerEar side="left" />
            <ConcaveCornerEar side="right" />

            {/* Bodi Utama Top-Docked Notch */}
            <motion.div
              layout
              transition={NOTCH_SPRING}
              style={{ backgroundColor: NOTCH_FILL }}
              className={`relative overflow-hidden text-white ${
                isExpanded
                  ? "rounded-b-[28px] sm:rounded-b-[32px]"
                  : "rounded-b-[24px] sm:rounded-b-[26px]"
              }`}
            >
              <motion.div
                layout="position"
                className={
                  isExpanded
                    ? "px-5 sm:px-6 pt-4 pb-3.5"
                    : "px-4 sm:px-5 pt-2.5 pb-2.5 flex items-center gap-3"
                }
              >
                {!isExpanded ? (
                  <>
                    {/* Ikon Status */}
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: tone.iconBg,
                        color: tone.accentColor,
                      }}
                    >
                      {renderIcon(15)}
                    </span>

                    {/* Judul + Subjudul 1 Baris (Memanfaatkan Lebar Notch) */}
                    <motion.div
                      key={alert.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className="min-w-0 flex-1"
                    >
                      <p className="text-[13.5px] sm:text-sm font-semibold text-white leading-tight truncate tracking-[-0.01em]">
                        {alert.message}
                      </p>
                      {hasSubtitle && (
                        <p className="text-xs text-white/65 leading-snug truncate mt-0.5">
                          {alert.subtitle}
                        </p>
                      )}
                    </motion.div>

                    {/* Tombol Aksi Cepat Inline (Desktop) + Indikator Expand / Tutup */}
                    <div className="flex items-center gap-1.5 shrink-0 pl-1">
                      {alert.onAction && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const fn = alert.onAction;
                            onDismiss();
                            fn?.();
                          }}
                          style={{
                            backgroundColor: tone.iconBg,
                            color: tone.accentColor,
                          }}
                          className="hidden sm:inline-flex items-center gap-1 h-7 px-3 rounded-full text-xs font-semibold hover:brightness-115 transition-all cursor-pointer"
                        >
                          <span>{alert.actionLabel || "Buka"}</span>
                          <ChevronRight size={13} strokeWidth={2.5} />
                        </button>
                      )}

                      {hasDetail ? (
                        <span
                          className="w-7 h-7 rounded-full bg-white/8 text-white/70 flex items-center justify-center"
                          title="Klik atau tarik ke bawah untuk melihat rincian"
                        >
                          <ChevronDown size={15} strokeWidth={2.2} />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDismiss();
                          }}
                          aria-label="Tutup notifikasi"
                          className="w-7 h-7 rounded-full bg-white/8 hover:bg-white/16 text-white/70 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X size={14} strokeWidth={2.2} />
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="space-y-3.5">
                    <div className="flex items-start gap-3.5">
                      <span
                        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          backgroundColor: tone.iconBg,
                          color: tone.accentColor,
                        }}
                      >
                        {renderIcon(18)}
                      </span>

                      <div className="min-w-0 flex-1">
                        <span
                          className="text-[11px] font-semibold tracking-wider uppercase block leading-none mb-1.5"
                          style={{ color: tone.accentColor }}
                        >
                          {tone.label}
                        </span>
                        <p className="text-sm sm:text-[15px] font-semibold text-white leading-snug break-words">
                          {alert.message}
                        </p>
                        {hasSubtitle && (
                          <p className="text-xs sm:text-sm font-normal text-white/75 leading-relaxed mt-1.5 break-words">
                            {alert.subtitle}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(false);
                          }}
                          aria-label="Ringkas notifikasi"
                          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/18 text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronUp size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDismiss();
                          }}
                          aria-label="Tutup notifikasi"
                          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/18 text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    </div>

                    {alert.onAction && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const fn = alert.onAction;
                          onDismiss();
                          fn?.();
                        }}
                        style={{ backgroundColor: tone.accentColor }}
                        className="w-full h-10 px-4 rounded-full text-xs sm:text-sm font-semibold text-[#07080a] flex items-center justify-center gap-1.5 hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                      >
                        <span>{alert.actionLabel || "Buka Detail"}</span>
                        <ChevronRight size={15} strokeWidth={2.5} />
                      </button>
                    )}
                  </div>
                )}
              </motion.div>

              {/* Dasar Notch: Indikator Progres + Handle Tarik Minimalis */}
              <div className="px-6 pb-2 flex flex-col items-center gap-1.5">
                <div className="h-[2.5px] w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-75 ease-linear"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: tone.barColor,
                      opacity: isHovered || isExpanded ? 0.5 : 0.95,
                    }}
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="w-9 h-[3px] rounded-full bg-white/20"
                />
              </div>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}