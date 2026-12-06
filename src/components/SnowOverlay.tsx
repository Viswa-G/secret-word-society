import { useEffect, useMemo, useState } from "react";
import Snowfall from "react-snowfall";

const SNOW_STORAGE_KEY = "sws_snow_enabled";
const SNOW_CHANGE_EVENT = "sws-snow-change";

export function getSnowEnabled(): boolean {
  if (typeof window === "undefined") return true;
  const saved = localStorage.getItem(SNOW_STORAGE_KEY);
  return saved === null ? true : saved === "true";
}

export function setSnowEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SNOW_STORAGE_KEY, enabled ? "true" : "false");
  window.dispatchEvent(new CustomEvent(SNOW_CHANGE_EVENT, { detail: enabled }));
}

function createSnowflakeSprite(strokeColor: string, branches: 6 | 8): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;

  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeColor;
  ctx.lineCap = "round";
  ctx.lineWidth = 3;

  for (let i = 0; i < branches; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / branches);

    // Main spoke
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();

    // Outer chevron
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, -r * 0.68);
    ctx.lineTo(0, -r * 0.52);
    ctx.lineTo(r * 0.22, -r * 0.68);
    ctx.stroke();

    // Inner chevron
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, -r * 0.4);
    ctx.lineTo(0, -r * 0.26);
    ctx.lineTo(r * 0.16, -r * 0.4);
    ctx.stroke();

    ctx.restore();
  }

  return canvas;
}

export function SnowOverlay() {
  const [mounted, setMounted] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    setMounted(true);
    setEnabled(getSnowEnabled());

    const handleChange = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      setEnabled(typeof detail === "boolean" ? detail : getSnowEnabled());
    };

    window.addEventListener(SNOW_CHANGE_EVENT, handleChange);
    return () => window.removeEventListener(SNOW_CHANGE_EVENT, handleChange);
  }, []);

  const snowflakeImages = useMemo(() => {
    if (!mounted || typeof document === "undefined") return undefined;
    return [
      createSnowflakeSprite("rgba(130, 180, 225, 0.7)", 6),
      createSnowflakeSprite("rgba(155, 198, 235, 0.55)", 6),
    ];
  }, [mounted]);

  if (!mounted || !enabled) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden" aria-hidden="true">
      <Snowfall
        images={snowflakeImages}
        snowflakeCount={32}
        radius={[8, 16]}
        speed={[0.4, 1.2]}
        wind={[-0.3, 0.5]}
        rotationSpeed={[-0.6, 0.6]}
        opacity={[0.5, 0.9]}
        style={{
          position: "fixed",
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
