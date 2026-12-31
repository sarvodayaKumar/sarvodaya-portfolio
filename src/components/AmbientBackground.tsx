"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useTheme } from "./ThemeProvider";
import { useIntro } from "./IntroContext";

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false });

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const DESKTOP_FINE_POINTER_QUERY = "(min-width: 1024px) and (pointer: fine)";

function subscribeMedia(query: string) {
  return (callback: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener("change", callback);
    return () => media.removeEventListener("change", callback);
  };
}

const subscribeMotionPreference = subscribeMedia(MOTION_QUERY);
const subscribeDesktopFinePointer = subscribeMedia(DESKTOP_FINE_POINTER_QUERY);

function getMotionPreference() {
  return !window.matchMedia(MOTION_QUERY).matches;
}
function getDesktopFinePointer() {
  return window.matchMedia(DESKTOP_FINE_POINTER_QUERY).matches;
}
function getServerSnapshot() {
  return false;
}

export default function AmbientBackground() {
  const { theme } = useTheme();
  const { ready } = useIntro();
  const enabled = useSyncExternalStore(subscribeMotionPreference, getMotionPreference, getServerSnapshot);
  const desktopFinePointer = useSyncExternalStore(subscribeDesktopFinePointer, getDesktopFinePointer, getServerSnapshot);
  const [sceneReady, setSceneReady] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 35, damping: 22 });
  const sy = useSpring(y, { stiffness: 35, damping: 22 });
  const light = theme === "light";

  useEffect(() => {
    if (!enabled || !desktopFinePointer) return;
    const onMove = (event: MouseEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [enabled, desktopFinePointer, x, y]);

  // Defer the heavy WebGL/Three.js bundle until the browser is idle on desktop devices
  // so it never blocks first paint, hydration, or user interactions.
  useEffect(() => {
    if (!enabled || !ready || !desktopFinePointer) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => setSceneReady(true), { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setSceneReady(true), 800);
    return () => window.clearTimeout(timer);
  }, [enabled, ready, desktopFinePointer]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bg-background" />
      <div
        className="absolute -left-[20%] -top-[20%] h-[70%] w-[70%] rounded-full blur-[90px]"
        style={{
          opacity: light ? 0.55 : 0.8,
          background: light
            ? "radial-gradient(circle, rgba(15,118,110,0.18) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(56,189,248,0.22) 0%, transparent 70%)",
          animation: enabled ? "aurora 16s ease-in-out infinite" : undefined,
        }}
      />
      <div
        className="absolute -right-[15%] top-[5%] h-[62%] w-[58%] rounded-full blur-[100px]"
        style={{
          opacity: light ? 0.4 : 0.7,
          background: light
            ? "radial-gradient(circle, rgba(68,64,60,0.12) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(99,102,241,0.22) 0%, transparent 70%)",
          animation: enabled ? "aurora-alt 20s ease-in-out infinite" : undefined,
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-[50%] bg-horizon-grid opacity-40" />
      {enabled && desktopFinePointer && sceneReady && (
        <div className="absolute inset-0 opacity-80">
          <Scene3D />
        </div>
      )}
      {enabled && desktopFinePointer && (
        <motion.div
          className="absolute h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            left: sx,
            top: sy,
            background: light
              ? "radial-gradient(circle, rgba(15,118,110,0.12) 0%, transparent 68%)"
              : "radial-gradient(circle, rgba(125,211,252,0.12) 0%, transparent 68%)",
          }}
        />
      )}
      <div className="bg-vignette absolute inset-0" />
      <div className="noise-overlay" />
    </div>
  );
}
