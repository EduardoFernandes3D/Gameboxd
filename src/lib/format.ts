export const STATUSES = [
  { value: "PLAYING", label: "Playing" },
  { value: "COMPLETED", label: "Completed" },
  { value: "HUNDRED", label: "100%" },
  { value: "SHELVED", label: "Shelved" },
  { value: "ABANDONED", label: "Abandoned" },
] as const;

export type Status = (typeof STATUSES)[number]["value"];

export function statusLabel(status?: string | null) {
  return STATUSES.find((s) => s.value === status)?.label ?? "";
}

export const PLATFORMS = [
  "PC · Steam",
  "PC · Other",
  "PlayStation 5",
  "PlayStation 4",
  "Xbox Series X|S",
  "Xbox One",
  "Nintendo Switch",
  "Nintendo Switch 2",
  "Mobile",
  "Other",
];

/** Rating is stored as half stars (1..10). Returns e.g. "★★★½". */
export function starText(rating?: number | null) {
  if (!rating) return "";
  return "★".repeat(Math.floor(rating / 2)) + (rating % 2 ? "½" : "");
}

export function hoursText(minutes?: number | null) {
  if (!minutes) return "0h";
  const h = minutes / 60;
  return h >= 10 ? `${Math.round(h)}h` : `${h.toFixed(1)}h`;
}

export function timeAgo(date?: Date | null) {
  if (!date) return "never";
  const s = (Date.now() - date.getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} minutes ago`;
  if (s < 86400) return `${Math.round(s / 3600)} hours ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export function splitList(value?: string | null) {
  return (value ?? "").split(",").map((v) => v.trim()).filter(Boolean);
}
