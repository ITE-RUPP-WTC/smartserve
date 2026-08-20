"use client";

import { useEffect, useState } from "react";
import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDocs,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type KeywordService = {
  id: string;
  name: string;
  category: string;
  providerName: string;
  keywords: string[];
};

export default function AdminSmartMatchPage() {
  const [services, setServices] = useState<KeywordService[] | null>(null);
  const [newKeyword, setNewKeyword] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const providersSnap = await getDocs(collection(db, "providers"));
      const providerNames = new Map(
        providersSnap.docs.map((d) => [
          d.id,
          String((d.data() as Record<string, unknown>).businessName ?? ""),
        ])
      );

      const unsub = onSnapshot(
        collection(db, "services"),
        (snap) => {
          const rows: KeywordService[] = [];
          snap.forEach((d) => {
            const s = d.data() as Record<string, unknown>;
            rows.push({
              id: d.id,
              name: String(s.name ?? ""),
              category: String(s.category ?? ""),
              providerName: providerNames.get(String(s.providerId)) ?? "—",
              keywords: (s.keywords as string[]) ?? [],
            });
          });
          rows.sort((a, b) => a.name.localeCompare(b.name));
          setServices(rows);
        },
        () => setServices([])
      );
      return unsub;
    }
    load();
  }, []);

  async function addKeyword(service: KeywordService) {
    const value = (newKeyword[service.id] ?? "").trim().toLowerCase();
    if (!value) return;
    if (service.keywords.includes(value)) {
      alert("That keyword already exists on this service.");
      return;
    }
    setSaving(service.id);
    try {
      await updateDoc(doc(db, "services", service.id), {
        keywords: arrayUnion(value),
      });
      setNewKeyword((prev) => ({ ...prev, [service.id]: "" }));
    } catch {
      alert("Could not add the keyword. Please try again.");
    } finally {
      setSaving(null);
    }
  }

  async function removeKeyword(service: KeywordService, keyword: string) {
    setSaving(`${service.id}-${keyword}`);
    try {
      await updateDoc(doc(db, "services", service.id), {
        keywords: arrayRemove(keyword),
      });
    } catch {
      alert("Could not remove the keyword. Please try again.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        ✨ SmartMatch Keywords
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        These keywords power the recommendation engine — when a customer
        describes a problem, SmartMatch matches it against these words. Improve
        results by adding keywords without touching any code.
      </p>

      {services === null && (
        <div className="mt-6 space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      )}

      {services !== null && (
        <div className="mt-6 space-y-4">
          {services.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900">{s.name}</h3>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {s.category}
                </span>
                <span className="text-xs text-slate-400">by {s.providerName}</span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {s.keywords.length > 0 ? (
                  s.keywords.map((k) => (
                    <span
                      key={k}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-700"
                    >
                      🔑 {k}
                      <button
                        type="button"
                        onClick={() => removeKeyword(s, k)}
                        disabled={saving === `${s.id}-${k}`}
                        aria-label={`Remove keyword ${k}`}
                        className="ml-0.5 rounded text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        ✕
                      </button>
                    </span>
                  ))
                ) : (
                  <span className="text-xs italic text-slate-400">
                    No keywords — this service won&apos;t appear in SmartMatch results!
                  </span>
                )}
              </div>

              {/* Add keyword */}
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newKeyword[s.id] ?? ""}
                  onChange={(e) =>
                    setNewKeyword((prev) => ({ ...prev, [s.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addKeyword(s);
                  }}
                  placeholder="Add keyword…"
                  aria-label={`Add keyword to ${s.name}`}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
                <button
                  type="button"
                  onClick={() => addKeyword(s)}
                  disabled={saving === s.id}
                  className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:opacity-60"
                >
                  + Add
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}