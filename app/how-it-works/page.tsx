import Link from "next/link";

const customerSteps = [
  {
    emoji: "💬",
    title: "1. Describe your problem",
    text: "Go to SmartMatch and write what's wrong in your own words — no technical terms needed. Example: \"My laptop is very slow and sometimes shuts down.\"",
  },
  {
    emoji: "✨",
    title: "2. Get smart recommendations",
    text: "SmartMatch analyzes your description and recommends the most relevant services, plus the best providers ranked by a transparent match score with a full explanation.",
  },
  {
    emoji: "⚖️",
    title: "3. Compare providers",
    text: "Check ratings, reviews, prices, locations and availability side by side. Every provider is verified by our team.",
  },
  {
    emoji: "📅",
    title: "4. Book and relax",
    text: "Pick your preferred date, time and budget, then send the booking request. Track its status live in your dashboard.",
  },
  {
    emoji: "⭐",
    title: "5. Leave a review",
    text: "Once the job is completed, rate your provider. Your review helps other customers find trusted help.",
  },
];

const providerSteps = [
  {
    emoji: "📝",
    title: "1. Register your business",
    text: "Create a free provider account with your business name, category and description.",
  },
  {
    emoji: "✓",
    title: "2. Get verified",
    text: "Our admin team reviews your profile. Once approved, you receive the Verified Provider badge that customers trust.",
  },
  {
    emoji: "🛠️",
    title: "3. List your services",
    text: "Add services with prices, descriptions and SmartMatch keywords — so customers find you when they need help.",
  },
  {
    emoji: "📅",
    title: "4. Manage bookings",
    text: "Receive booking requests instantly. Accept, start and complete jobs — your stats and earnings update automatically.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-600">
          How It Works
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          From problem to solved
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-slate-500">
          SmartServe connects customers with trusted local service providers in
          a few simple steps — for both sides of the marketplace.
        </p>
      </div>

      {/* For customers */}
      <section className="mt-12">
        <h2 className="text-2xl font-bold text-slate-900">👥 For Customers</h2>
        <div className="mt-6 space-y-4">
          {customerSteps.map((s) => (
            <div
              key={s.title}
              className="flex gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-2xl">
                {s.emoji}
              </span>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {s.title}
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-500">
                  {s.text}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 text-center">
          <Link
            href="/smart-match"
            className="inline-block rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
          >
            ✨ Try SmartMatch Now
          </Link>
        </div>
      </section>

      {/* For providers */}
      <section className="mt-14">
        <h2 className="text-2xl font-bold text-slate-900">🛠️ For Providers</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {providerSteps.map((s) => (
            <div
              key={s.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                {s.emoji}
              </span>
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                {s.title}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 text-center">
          <Link
            href="/register"
            className="inline-block rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            Join as a Provider — Free
          </Link>
        </div>
      </section>
    </div>
  );
}