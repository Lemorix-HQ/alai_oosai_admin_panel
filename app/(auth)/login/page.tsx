"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useFormik } from "formik";
import Link from "next/link";
import { Suspense, useState } from "react";
import { emailLoginSchema } from "@/src/validations/auth.validation";
import { loginAction } from "@/src/actions/auth.actions";

/**
 * `next` comes from the URL, so it is attacker-controllable. Without this,
 * /login?next=https://evil.example sends somebody off-site the instant they
 * sign in successfully — on a link that genuinely is the parish panel, which is
 * what makes it useful for phishing.
 *
 * Only a path on this site is allowed: one leading slash, and not two (`//host`
 * is a protocol-relative URL to somewhere else).
 */
function safeNext(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [apiError, setApiError] = useState<string | null>(null);
  const justReset = params.get("reset") === "1";

  const formik = useFormik({
    initialValues: { email: "", password: "" },
    validationSchema: emailLoginSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setApiError(null);
      try {
        const res = await loginAction(values.email, values.password);
        if (res.success) router.push(safeNext(params.get("next")));
        else setApiError(res.message || "Could not sign you in. Please try again.");
      } catch {
        setApiError("Network error. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <form className="w-full space-y-5" onSubmit={formik.handleSubmit}>
      {justReset && (
        <p className="text-sm text-success bg-success-container border border-success/30 rounded-lg px-3 py-2">
          Password updated. Sign in with your new password.
        </p>
      )}

      <div className="space-y-2">
        <label
          className="block text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--on-surface-variant)" }}
          htmlFor="email"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          className="w-full px-4 py-3 border rounded-lg text-sm focus:outline-none focus:ring-2"
          style={{ borderColor: "var(--outline-variant)" }}
          value={formik.values.email}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
        />
        {formik.touched.email && formik.errors.email && (
          <p className="text-xs text-error">{formik.errors.email}</p>
        )}
      </div>

      <div className="space-y-2">
        <label
          className="block text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--on-surface-variant)" }}
          htmlFor="password"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="w-full px-4 py-3 border rounded-lg text-sm focus:outline-none focus:ring-2"
          style={{ borderColor: "var(--outline-variant)" }}
          value={formik.values.password}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
        />
        {formik.touched.password && formik.errors.password && (
          <p className="text-xs text-error">{formik.errors.password}</p>
        )}
      </div>

      {apiError && (
        <p className="text-sm text-on-error-container bg-error-container border border-error/30 rounded-lg px-3 py-2">
          {apiError}
        </p>
      )}

      <button
        type="submit"
        disabled={formik.isSubmitting}
        className="w-full py-3 rounded-lg text-on-primary font-semibold text-sm disabled:opacity-60 cursor-pointer"
        style={{ backgroundColor: "var(--primary)" }}
      >
        {formik.isSubmitting ? "Signing in…" : "Sign in"}
      </button>

      <p className="text-center">
        <Link href="/forgot-password" className="text-xs font-medium underline" style={{ color: "var(--primary)" }}>
          Forgot password?
        </Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="bg-login-gradient min-h-screen flex items-center justify-center p-6">
      <main className="w-full max-w-[400px] bg-surface-container-lowest rounded-lg shadow-2xl p-10 flex flex-col items-center">
        <header className="flex flex-col items-center mb-8">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center mb-4 shadow-inner"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <span className="text-on-primary font-extrabold text-lg tracking-tighter">AO</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--primary)" }}>
            Alai Oosai Admin
          </h1>
          <p className="text-sm font-medium mt-1" style={{ color: "var(--on-surface-variant)" }}>
            Parish Admin Portal
          </p>
        </header>
        {/* useSearchParams needs a boundary during prerender. */}
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
