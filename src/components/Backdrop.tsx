"use client";

import { useImageFailed } from "./useImageFailed";

export function Backdrop({ src }: { src?: string | null }) {
  const { ref, failed, onError } = useImageFailed(src);
  return (
    <div className="absolute inset-x-0 top-0 h-[520px] overflow-hidden">
      <div className="h-full w-full bg-[radial-gradient(ellipse_70%_90%_at_60%_20%,#B8331F_0%,#4A0F1C_45%,#0E1116_100%)]" />
      {src && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" ref={ref}
          onError={onError} className="absolute inset-0 h-full w-full object-cover opacity-70" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-bg/60 via-bg/30 to-bg" />
    </div>
  );
}
