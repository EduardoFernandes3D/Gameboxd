import Link from "next/link";
import { starText } from "@/lib/format";

export function SectionHeader({ title, href, linkLabel, accent }: { title: string; href?: string; linkLabel?: string; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between border-b border-line pb-2.5">
      <h2 className="label">{title}</h2>
      {href && (
        <Link href={href} className={`text-[13px] font-semibold ${accent ? "text-backlog" : "text-muted hover:text-text"}`}>
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

export function Stars({ rating, className = "" }: { rating?: number | null; className?: string }) {
  if (!rating) return null;
  return <span className={`tracking-[0.05em] text-primary ${className}`}>{starText(rating)}</span>;
}

export function PageTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-7 pt-12 lg:px-20">
      <h1 className="font-display text-5xl font-black leading-none tracking-[-0.03em] text-white lg:text-[56px]">{children}</h1>
      {right}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-10 text-[15px] leading-6 text-muted">{children}</p>;
}

export function Loading() {
  return <div className="px-6 py-16 text-sm text-muted lg:px-20">Loading…</div>;
}
