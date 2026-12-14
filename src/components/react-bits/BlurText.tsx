"use client";

import type { CSSProperties } from "react";

interface BlurTextProps {
  text: string;
  className?: string;
  delayStepMs?: number;
  animateBy?: "words" | "chars";
}

export default function BlurText({
  text,
  className = "",
  delayStepMs = 55,
  animateBy = "words",
}: BlurTextProps) {
  const parts = animateBy === "words" ? text.split(" ") : Array.from(text);

  return (
    <span className={`rb-blur-text ${className}`}>
      {parts.map((part, index) => (
        <span
          key={`${part}-${index}`}
          className="rb-blur-unit"
          style={{ "--rb-delay": `${index * delayStepMs}ms` } as CSSProperties}
        >
          {part}
          {animateBy === "words" && index < parts.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </span>
  );
}
