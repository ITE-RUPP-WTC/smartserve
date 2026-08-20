"use client";

import { useState } from "react";
import { doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { demoCategories, demoProviders, demoServices } from "@/lib/demoData";

export default function SeedPage() {
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSeed() {
    setStatus("working");
    setMessage("");
    try {
      const batch = writeBatch(db);

      demoCategories.forEach((c) => {
        batch.set(doc(db, "categories", c.id), { ...c, createdAt: serverTimestamp() });
      });

      demoProviders.forEach((p) => {
        batch.set(doc(db, "providers", p.id), { ...p, createdAt: serverTimestamp() });
      });

      demoServices.forEach((s) => {
        batch.set(doc(db, "services", s.id), { ...s, isActive: true, createdAt: serverTimestamp() });
      });

      await batch.commit();

      setStatus("done");
      setMessage(
        `Success! Added ${demoCategories.length} categories, ${demoProviders.length} providers, and ${demoServices.length} services to Firestore.`
      );
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">Seed Demo Data</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        This is a developer tool. Clicking the button fills Firestore with demo
        categories, providers and services. It is safe to click again — it only
        overwrites the same documents.
      </p>

      <button
        type="button"
        onClick={handleSeed}
        disabled={status === "working"}
        className="mt-6 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "working" ? "Writing to Firestore…" : "Seed Demo Data"}
      </button>

      {message && (
        <div
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            status === "error"
              ? "border-red-200 bg-red-50 text-red-600"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {message}
        </div>
      )}

      {status === "done" && (
        <p className="mt-4 text-sm text-slate-500">
          Now open{" "}
          <a href="/services" className="font-semibold text-brand-600 hover:text-brand-700">
            the Services page
          </a>{" "}
          to see your data come alive!
        </p>
      )}
    </div>
  );
}