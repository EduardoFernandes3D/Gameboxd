import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import "./globals.css";
import { MobileTabs, Nav } from "@/components/Nav";
import { getCurrentUser } from "@/lib/user";

export const metadata: Metadata = {
  title: "Gameboxd",
  description: "Your diary of the games you play.",
};

async function Avatar() {
  await connection();
  const user = await getCurrentUser();
  const initials = user.name.slice(0, 2).toUpperCase();
  return (
    <Link
      href="/profile"
      className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-gradient-to-br from-backlog to-like text-sm font-extrabold text-bg"
      title="Profile"
    >
      {initials}
    </Link>
  );
}

const avatarFallback = <span className="h-[34px] w-[34px] rounded-full bg-surface" />;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col pb-20 md:pb-0">
        <Suspense fallback={<div className="h-[75px] border-b border-line" />}>
          <Nav
            avatar={
              <Suspense fallback={avatarFallback}>
                <Avatar />
              </Suspense>
            }
          />
        </Suspense>
        <main className="flex flex-1 flex-col">{children}</main>
        <Suspense>
          <MobileTabs />
        </Suspense>
      </body>
    </html>
  );
}
