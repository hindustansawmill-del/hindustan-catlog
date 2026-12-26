"use client";

import { useState } from "react";

interface LogoMarkProps {
  src?: string;
  alt?: string;
  className?: string;
}

export function LogoMark({
  src = "/logo.jpg",
  alt = "Hindustan Saw Mills & Wood Industries",
  className = "h-10 w-10 object-contain",
}: LogoMarkProps) {
  const [imgSrc, setImgSrc] = useState(src || "/logo.jpg");

  return (
    <img
      src={imgSrc}
      alt={alt}
      className={`rounded-xl bg-white p-0.5 shadow-xs ${className}`}
      onError={() => {
        if (imgSrc !== "/logo-fallback.svg") {
          setImgSrc("/logo-fallback.svg");
        }
      }}
    />
  );
}
