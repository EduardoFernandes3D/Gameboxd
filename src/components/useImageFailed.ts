"use client";

import { useEffect, useRef, useState } from "react";

/** Tracks whether an <img> failed, including failures that happen before hydration. */
export function useImageFailed(src?: string | null) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [src]);
  return { ref, failed, onError: () => setFailed(true) };
}
