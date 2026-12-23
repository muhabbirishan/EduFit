"use client";

import { useState } from "react";

interface SmartImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
}

/**
 * Menggunakan gambar online (Unsplash) sebagai sumber utama dan otomatis
 * beralih ke gambar cadangan lokal di `public/images/` bila gambar online gagal dimuat.
 */
export default function SmartImage({
  src,
  fallbackSrc,
  alt,
  className = "",
  loading = "lazy",
}: SmartImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const activeSrc = failedSrc === src ? fallbackSrc : src;

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      onError={() => {
        if (activeSrc !== fallbackSrc) {
          setFailedSrc(src);
        }
      }}
      className={className}
    />
  );
}
