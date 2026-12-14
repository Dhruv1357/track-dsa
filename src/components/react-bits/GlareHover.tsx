"use client";

import type { ReactNode } from "react";

interface GlareHoverProps {
  children: ReactNode;
  className?: string;
}

export default function GlareHover({ children, className = "" }: GlareHoverProps) {
  return (
    <div className={`rb-glare-hover ${className}`}>
      {children}
      <span className="rb-glare-sweep" aria-hidden="true" />
    </div>
  );
}
