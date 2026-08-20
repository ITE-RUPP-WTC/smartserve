"use client";

import { useState } from "react";

const avatarColors: Record<string, string> = {
  Technology: "bg-blue-600",
  "Home Services": "bg-amber-600",
  "Design & Creative": "bg-purple-600",
  Education: "bg-emerald-600",
  Beauty: "bg-pink-600",
  Automotive: "bg-slate-600",
  Events: "bg-rose-600",
};

export default function ProviderLogo({
  name,
  logoUrl,
  category,
  className = "h-12 w-12 text-sm",
  rounded = "rounded-full",
}: {
  name: string;
  logoUrl?: string;
  category?: string;
  className?: string;
  rounded?: string;
}) {
  const [failed, setFailed] = useState(false);

  // Real photo available → show it
  if (logoUrl && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt={`${name} logo`}
        onError={() => setFailed(true)}
        className={`shrink-0 object-cover ${rounded} ${className}`}
      />
    );
  }

  // Fallback → colored initials circle
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const bg = avatarColors[category ?? ""] ?? "bg-slate-600";

  return (
    <span
      className={`flex shrink-0 items-center justify-center font-bold text-white ${bg} ${rounded} ${className}`}
    >
      {initials}
    </span>
  );
}