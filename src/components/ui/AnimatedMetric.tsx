"use client";

import { useEffect, useRef, useState } from "react";

type AnimatedMetricProps = {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
  className?: string;
};

export default function AnimatedMetric({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  duration = 760,
  className = "",
}: AnimatedMetricProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const currentValue = useRef(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduceMotion || duration <= 0) {
      currentValue.current = value;
      setDisplayValue(value);
      return;
    }

    const from = currentValue.current;
    const startedAt = performance.now();
    let frame = 0;
    const animate = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - startedAt) / duration));
      const eased = 1 - (1 - progress) ** 4;
      const nextValue = from + (value - from) * eased;
      currentValue.current = nextValue;
      setDisplayValue(nextValue);
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [duration, value]);

  const format = (number: number) => {
    const safe = Math.abs(number) < 1e-6 ? 0 : number;
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(safe);
  };

  return <span className={`animated-metric${className ? ` ${className}` : ""}`} aria-label={`${prefix}${format(value)}${suffix}`}>
    <span aria-hidden="true">{prefix}{format(displayValue)}{suffix}</span>
  </span>;
}
