import Image from "next/image";

/** The Alai Oosai app icon — the same artwork as the mobile app. */
export default function BrandMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src="/app-icon.png"
      alt="Alai Oosai"
      width={size}
      height={size}
      priority
      className={`shrink-0 rounded-[22%] shadow-md ${className}`}
    />
  );
}
