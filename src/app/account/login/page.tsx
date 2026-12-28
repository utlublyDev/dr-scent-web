import Link from "next/link"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { getLocale } from "@/lib/i18n"
import { getCustomer, signIn } from "@/lib/auth"

export const instant = false
export const metadata: Metadata = { title: "Sign in — Dr. Scent" }

const ERRORS: Record<string, { en: string; ar: string }> = {
  credentials: { en: "That email and password don't match an account.", ar: "البريد أو كلمة المرور غير صحيحة." },
  missing: { en: "Enter your email and password.", ar: "أدخل البريد وكلمة المرور." },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>
}) {
  const [{ error, next }, locale, customer] = await Promise.all([searchParams, getLocale(), getCustomer()])
  const ar = locale === "ar"
  if (customer) redirect("/account")

  const message = error ? (ERRORS[error] ?? null) : null
  const forOrder = (next ?? "").startsWith("/order")

  return (
    <div className="ds-wrap ds-auth-page">
      <div className="ds-auth-card" data-reveal-single="">
        <h1>{ar ? "تسجيل الدخول" : "Sign in"}</h1>
        <p className="ds-muted">
          {forOrder
            ? ar
              ? "سجّل الدخول لعرض طلبك — استخدم البريد الذي أدخلته عند الشراء."
              : "Sign in to view your order — use the email you entered at checkout."
            : ar
              ? "طلباتك، نقاط الولاء والأجهزة المقترنة في مكان واحد."
              : "Your orders, loyalty points and paired devices in one place."}
        </p>

        {message && (
          <div className="ds-notice ds-notice-warn" role="alert">
            <b>{ar ? "تعذّر الدخول" : "Sign-in failed"}</b>
            <span>{ar ? message.ar : message.en}</span>
          </div>
        )}

        <form action={signIn} className="ds-auth-form">
          <input type="hidden" name="next" value={next ?? "/account"} />
          <label className="ds-field">
            <span>{ar ? "البريد الإلكتروني" : "Email"}</span>
            <input className="ds-input" name="email" type="email" autoComplete="email" required />
          </label>
          <label className="ds-field">
            <span>{ar ? "كلمة المرور" : "Password"}</span>
            <input className="ds-input" name="password" type="password" autoComplete="current-password" required />
          </label>
          <button className="ds-btn ds-btn-gold ds-btn-block" type="submit">
            {ar ? "دخول" : "Sign in"}
          </button>
        </form>

        <p className="ds-auth-alt">
          {ar ? "ليس لديك حساب؟" : "New here?"}{" "}
          <Link href={`/account/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
            {ar ? "أنشئ حساباً" : "Create an account"}
          </Link>
        </p>
      </div>
    </div>
  )
}
