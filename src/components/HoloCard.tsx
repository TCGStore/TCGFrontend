"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";

/**
 * Inclina la imagen según el puntero y mueve un brillo tornasol encima, como al girar
 * una carta holo bajo la luz. Con "reducir movimiento" queda quieta (ver globals.css).
 */
export function HoloCard({ children, sealed }: { children: ReactNode; sealed?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--ry", `${(px - 0.5) * 22}deg`);
    el.style.setProperty("--rx", `${(0.5 - py) * 22}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
    el.style.setProperty("--shine", "1");
    if (!active) setActive(true);
  }

  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--shine", "0");
    setActive(false);
  }

  return (
    <div
      ref={ref}
      className={`holo${sealed ? " is-sealed" : ""}`}
      data-active={active}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
      <div className="holo-glare" aria-hidden="true" />
    </div>
  );
}
