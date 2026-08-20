"use client";

import { useState, type FormEvent } from "react";
import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./AuthProvider";

export type ReviewBookingInfo = {
  id: string;
  serviceName: string;
  providerId: string;
  providerName: string;
};

export default function ReviewModal({
  booking,
  onClose,
}: {
  booking: ReviewBookingInfo;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (rating === 0) {
      setError("Please select a star rating.");
      return;
    }
    if (!comment.trim()) {
      setError("Please write a few words about your experience.");
      return;
    }

    setSubmitting(true);
    try {
      // 1. Save the review (review ID = booking ID → one review per booking!)
      await setDoc(doc(db, "reviews", booking.id), {
        bookingId: booking.id,
        customerId: user?.uid,
        customerName: user?.fullName ?? "Customer",
        providerId: booking.providerId,
        providerName: booking.providerName,
        serviceName: booking.serviceName,
        rating,
        comment: comment.trim(),
        createdAt: serverTimestamp(),
      });

      // 2. Recalculate the provider's average rating
      const providerRef = doc(db, "providers", booking.providerId);
      const providerSnap = await getDoc(providerRef);
      if (providerSnap.exists()) {
        const data = providerSnap.data();
        const oldTotal = Number(data.totalReviews ?? 0);
        const oldRating = Number(data.rating ?? 0);
        const newAverage = (oldRating * oldTotal + rating) / (oldTotal + 1);
        await updateDoc(providerRef, {
          rating: Math.round(newAverage * 10) / 10,
          totalReviews: increment(1),
        });
      }

      // 3. Mark the booking as reviewed (hides the button — live!)
      await updateDoc(doc(db, "bookings", booking.id), { reviewed: true });

      setDone(true);
    } catch {
      setError("Could not submit your review. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Review ${booking.providerName}`}
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-6 sm:rounded-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {done ? (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-3xl">
              ⭐
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">
              Thank you for your review!
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Your feedback helps other customers find trusted providers.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Rate your experience
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {booking.serviceName} · {booking.providerName}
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

            {/* Star picker */}
            <div className="mt-6">
              <p className="mb-2 text-sm font-medium text-slate-700">Your rating</p>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = (hover || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHover(star)}
                      onMouseLeave={() => setHover(0)}
                      aria-label={`${star} star${star > 1 ? "s" : ""}`}
                      className="rounded-lg p-1 transition hover:scale-110"
                    >
                      <svg
                        className={`h-9 w-9 ${filled ? "text-amber-400" : "text-slate-300"}`}
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.446a1 1 0 0 0-.364 1.118l1.287 3.957c.3.922-.756 1.688-1.54 1.118l-3.366-2.446a1 1 0 0 0-1.176 0l-3.367 2.446c-.783.57-1.838-.196-1.539-1.118l1.286-3.957a1 1 0 0 0-.363-1.118L2.061 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .951-.69l1.287-3.957Z" />
                      </svg>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="review-comment"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Your review
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How was the service? Were they on time? Would you recommend them?"
                  className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Submitting…" : "Submit Review"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}