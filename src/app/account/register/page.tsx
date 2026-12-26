import Link from "next/link"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { getLocale } from "@/lib/i18n"
import { getCustomer, signUp } from "@/lib/auth"

export const instant = false
export const metadata: Metadata = { title: "Create account — Dr. Scent" }

const ERRORS: Record<string, { en: string; ar: string }> = {
  weak: { en: "Use at least 8 characters for the password.", ar: "استخدم ٨ أحرف على الأقل لكلمة المرور." },
  exists: { en: "That email already has an account — try signing in.", ar: "هذا البريد مسجل مسبقاً — جرّب الدخول." },
  failed: { en: "Could not create the account. Try again.", ar: "تعذّر إنشاء الحساب. حاول مرة أخرى." },
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>
}) {
  const [{ error, next }, locale, customer] = await Promise.all([searchParams, getLocale(), getCustomer()])
  const ar = locale === "ar"
  if (customer) redirect("/account")
  const message = error ? (ERRORS[error] ?? null) : null

  return (
    <div className="ds-wrap ds-auth-page">
      <div className="ds-auth-card" data-reveal-single="">
        <p className="ds-eyebrow">{ar ? "حساب جديد" : "New account"}</p>
        <h1>{ar ? "أنشئ حسابك" : "Create your account"}</h1>
        <p className="ds-muted">
          {ar
            ? "حساب واحد لكل أسواق الخليج: الطلبات، النقاط، والأجهزة."
            : "One account across the GCC: orders, points and devices."}
        </p>

        {message && (
          <div className="ds-notice ds-notice-warn" role="alert">
            <b>{ar ? "تعذّر إنشاء الحساب" : "Could not create the account"}</b>
            <span>{ar ? message.ar : message.en}</span>
          </div>
        )}

        <form action={signUp} className="ds-auth-form">
          <input type="hidden" name="next" value={next ?? "/account"} />
          <div className="ds-field-2">
            <label className="ds-field">
              <span>{ar ? "الاسم الأول" : "First name"}</span>
              <input className="ds-input" name="first_name" autoComplete="given-name" />
            </label>
            <label className="ds-field">
              <span>{ar ? "اسم العائلة" : "Last name"}</span>
              <input className="ds-input" name="last_name" autoComplete="family-name" />
            </label>
          </div>
          <label className="ds-field">
            <span>{ar ? "البريد الإلكتروني" : "Email"}</span>
            <input className="ds-input" name="email" type="email" autoComplete="email" required />
          </label>
          <label className="ds-field">
            <span>{ar ? "كلمة المرور" : "Password"}</span>
            <input
              className="ds-input"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          <button className="ds-btn ds-btn-gold ds-btn-block" type="submit">
            {ar ? "إنشاء الحساب" : "Create account"}
          </button>
        </form>

        <p className="ds-auth-alt">
          {ar ? "لديك حساب بالفعل؟" : "Already have an account?"}{" "}
          <Link href={`/account/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
            {ar ? "تسجيل الدخول" : "Sign in"}
          </Link>
        </p>
      </div>
    </div>
  )
}
