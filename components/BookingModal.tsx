"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./AuthProvider";

const inputClass =
  "block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export type BookingServiceInfo = {
  id: string;
  name: string;
  priceMin: number;
  priceMax: number;
  locationType: string;
};

export type BookingProviderInfo = {
  id: string;
  businessName: string;
};

export default function BookingModal({
  service,
  provider,
  onClose,
}: {
  service: BookingServiceInfo;
  provider: BookingProviderInfo;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!user || user.role !== "customer") {
      setError("You need a customer account to book this service.");
      return;
    }
    if (!date) {
      setError("Please choose a date.");
      return;
    }
    if (date < today) {
      setError("Please choose today or a future date.");
      return;
    }
    if (!time) {
      setError("Please choose a time.");
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, "bookings"), {
        customerId: user.uid,
        customerName: user.fullName,
        customerPhone: user.phone ?? "",
        providerId: provider.id,
        providerName: provider.businessName,
        serviceId: service.id,
        serviceName: service.name,
        priceMin: service.priceMin,
        priceMax: service.priceMax,
        locationType: service.locationType,
        bookingDate: date,
        bookingTime: time,
        customerNote: note.trim(),
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setBooked(true);
    } catch {
      setError("Could not create your booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Book ${service.name}`}
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-6 sm:rounded-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {booked ? (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl">
              ✅
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">
              Booking request sent!
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Your request for <strong>{service.name}</strong> with{" "}
              <strong>{provider.businessName}</strong> is now{" "}
              <span className="font-semibold text-amber-600">pending</span>. The
              provider will confirm soon.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Link
                href="/dashboard/bookings"
                className="flex-1 rounded-xl bg-brand-500 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-brand-600"
              >
                View My Bookings
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Keep Browsing
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Book this service</h3>
                <p className="mt-1 text-sm text-slate-500">
                  {service.name} · ${service.priceMin}–${service.priceMax}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="booking-date" className={labelClass}>
                  Preferred date
                </label>
                <input
                  id="booking-date"
                  type="date"
                  value={date}
                  min={today}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="booking-time" className={labelClass}>
                  Preferred time
                </label>
                <input
                  id="booking-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="booking-note" className={labelClass}>
                  Note for the provider (optional)
                </label>
                <textarea
                  id="booking-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Anything they should know before arriving?"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Sending request…" : "Send Booking Request"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}