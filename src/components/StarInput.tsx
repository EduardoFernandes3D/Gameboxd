"use client";

import { useState } from "react";

/** Half-star rating input (value 1..10). Click the left half of a star for a half. */
export function StarInput({
  value,
  onChange,
  size = 30,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  size?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;
  return (
    <div className="flex" onMouseLeave={() => setHover(null)} role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const full = shown >= star * 2;
        const half = !full && shown === star * 2 - 1;
        return (
          <span key={star} className="relative cursor-pointer select-none" style={{ fontSize: size, lineHeight: 1, width: size * 1.05 }}>
            <span className="text-line">★</span>
            {(full || half) && (
              <span className="absolute inset-0 overflow-hidden text-primary" style={{ width: half ? "50%" : "100%" }}>
                ★
              </span>
            )}
            <button
              type="button"
              aria-label={`${star - 0.5} stars`}
              className="absolute inset-y-0 left-0 w-1/2"
              onMouseEnter={() => setHover(star * 2 - 1)}
              onClick={() => onChange(value === star * 2 - 1 ? null : star * 2 - 1)}
            />
            <button
              type="button"
              aria-label={`${star} stars`}
              className="absolute inset-y-0 right-0 w-1/2"
              onMouseEnter={() => setHover(star * 2)}
              onClick={() => onChange(value === star * 2 ? null : star * 2)}
            />
          </span>
        );
      })}
    </div>
  );
}
