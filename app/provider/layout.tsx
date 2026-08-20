"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

const navItems = [
  { href: "/provider/dashboard", label: "Dashboard", emoji: "📊" },
  { href: "/provider/services", label: "My Services", emoji: "🛠️" },
  { href: "/provider/bookings", label: "Bookings", emoji: "📅" },
  { href: "/provider/availability", label: "Availability", emoji: "⏰" },
];

export default function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Guard: only providers can open ANY /provider/... page
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (user.role !== "provider") router.replace("/dashboard");
  }, [loading, user, router]);

  if (loading || !user || user.role !== "provider") {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center text-slate-500 sm:px-6 lg:px-8">
        Loading…
      </div>
    );
  }

  return (
    <div className="bg-slate-50/60">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-[230px_1fr] lg:gap-8">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block">
            <nav className="sticky top-24 space-y-1 rounded-2xl border border-slate-200 bg-white p-3">
              {navItems.map((item) => {
                const active =
                  pathname === item.href ||
                  pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-brand-50 text-brand-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span aria-hidden="true">{item.emoji}</span>
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>

          <div>
            {/* Mobile nav — horizontal pills */}
            <nav className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
              {navItems.map((item) => {
                const active =
                  pathname === item.href ||
                  pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${
                      active
                        ? "border-brand-500 bg-brand-500 text-white"
                        : "border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    {item.emoji} {item.label}
                  </Link>
                );
              })}
            </nav>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
}