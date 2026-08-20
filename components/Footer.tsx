import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <Logo size={28} />
            <p className="mt-3 max-w-xs text-sm leading-6 text-slate-500">
              Find the right service. Find the right provider.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Explore</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <Link href="/services" className="transition hover:text-slate-900">
                  Browse Services
                </Link>
              </li>
              <li>
                <Link href="/providers" className="transition hover:text-slate-900">
                  Providers
                </Link>
              </li>
              <li>
                <Link href="/smart-match" className="transition hover:text-slate-900">
                  SmartMatch
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">For Providers</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <Link href="/register" className="transition hover:text-slate-900">
                  Join as a Provider
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="transition hover:text-slate-900">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Account</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <Link href="/login" className="transition hover:text-slate-900">
                  Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="transition hover:text-slate-900">
                  Register
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <p className="mt-10 border-t border-slate-200 pt-6 text-center text-sm text-slate-400">
          © {new Date().getFullYear()} SmartServe — Connecting customers with trusted local service providers.
        </p>
      </div>
    </footer>
  );
}