"use client";

import Image from "next/image";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span className={`jam-brand-mark ${className}`.trim()} aria-label="JAM">
      <Image className="jam-brand-mark-light" src={`${basePath}/brand/jam-mark-black.svg`} alt="JAM" width={72} height={49} priority />
      <Image className="jam-brand-mark-dark" src={`${basePath}/brand/jam-mark-white.svg`} alt="" aria-hidden="true" width={72} height={49} priority />
    </span>
  );
}
