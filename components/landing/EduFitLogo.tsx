"use client";

interface EduFitLogoProps {
  variant: "white" | "black";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "w-[82px] h-[20px] min-[375px]:w-[94px] min-[375px]:h-[22px] sm:w-[106px] sm:h-[25px]",
  md: "w-[96px] h-[23px] sm:w-[116px] sm:h-[27px]",
  lg: "w-[120px] h-[28px] sm:w-[138px] sm:h-[32px]",
};

/**
 * Menampilkan logo asli `/images/logo-putih.png` atau `/images/logo-hitam.png`
 * dengan pemangkasan proporsional terhadap margin transparan kanvas 1:1.
 */
export default function EduFitLogo({
  variant,
  size = "sm",
  className = "",
}: EduFitLogoProps) {
  const src =
    variant === "white"
      ? "/images/logo-putih.png"
      : "/images/logo-hitam.png";

  return (
    <span
      className={`relative inline-block overflow-hidden align-middle shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={src}
        alt="EduFit"
        className="absolute left-1/2 top-1/2 w-[122%] max-w-none h-auto -translate-x-[51.4%] -translate-y-[44.8%] select-none pointer-events-none"
      />
    </span>
  );
}
