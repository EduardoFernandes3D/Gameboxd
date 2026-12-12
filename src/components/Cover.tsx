"use client";

import { useImageFailed } from "./useImageFailed";

// Gradients used when a game has no cover art (or it fails to load).
const FALLBACKS = [
  ["#E0482E", "#4A0F1C"],
  ["#F2C94C", "#7A3D12"],
  ["#2DBE8C", "#0B2A3A"],
  ["#9B8CFF", "#1E1640"],
  ["#C7D2DA", "#2E3A44"],
  ["#FF8FB1", "#3B1530"],
  ["#5B7CFA", "#121A3A"],
  ["#B4E05A", "#22361A"],
];

function pick(title: string) {
  let h = 0;
  for (const c of title) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return FALLBACKS[h % FALLBACKS.length];
}

export function Cover({
  title,
  src,
  className = "",
  titleSize = "text-base",
  dim = false,
}: {
  title: string;
  src?: string | null;
  className?: string;
  titleSize?: string;
  dim?: boolean;
}) {
  const { ref, failed, onError } = useImageFailed(src);
  const [a, b] = pick(title);
  return (
    <div
      className={`relative aspect-[3/4] overflow-hidden rounded-[4px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] ${dim ? "opacity-55" : ""} ${className}`}
      style={{ background: `linear-gradient(165deg, ${a} 0%, ${b} 100%)` }}
    >
      <span
        className={`absolute inset-x-0 bottom-0 p-3 font-display font-black leading-tight tracking-tight text-white ${titleSize}`}
      >
        {title}
      </span>
      {src && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={title}
          loading="lazy"
          ref={ref}
          onError={onError}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </div>
  );
}
