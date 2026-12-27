"use client"

import { useEffect, useRef, useState } from "react"
import type { ChatCopy } from "./copy"
import type { OtpResult } from "./useChat"

export type IdentityMode = "email" | "phone"

/**
 * Identity flows inside the panel.
 *
 * The code is never judged here: both steps call the API and the API's answer is the only truth
 * ("verified" / "wrong_code" / "expired" / …). Errors are translated into human sentences — a raw
 * status code or a stack never reaches the customer.
 */
export function IdentityPanel({
  mode,
  copy,
  onClose,
  startEmail,
  confirmEmail,
  startPhone,
  confirmPhone,
}: {
  mode: IdentityMode
  copy: ChatCopy
  onClose: () => void
  startEmail: (email: string) => Promise<OtpResult>
  confirmEmail: (code: string) => Promise<OtpResult>
  startPhone: (phone: string) => Promise<OtpResult>
  confirmPhone: (code: string) => Promise<OtpResult>
}) {
  const [step, setStep] = useState<"request" | "code">("request")
  const [value, setValue] = useState("")
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const firstField = useRef<HTMLInputElement>(null)

  useEffect(() => {
    firstField.current?.focus()
  }, [step])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1_000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const request = async () => {
    setBusy(true)
    setError(null)
    const result = mode === "email" ? await startEmail(value.trim()) : await startPhone(value.trim())
    setBusy(false)
    if (!result.ok) {
      setError(mode === "email" ? copy.sendFailed : copy.linkFailed)
      return
    }
    setStep("code")
    setNotice(mode === "email" ? copy.emailSent : copy.phoneSent)
    setCooldown(30)
  }

  const confirm = async () => {
    setBusy(true)
    setError(null)
    const result = mode === "email" ? await confirmEmail(code.trim()) : await confirmPhone(code.trim())
    setBusy(false)
    if (result.ok) {
      setNotice(mode === "email" ? copy.identityEmailVerified : copy.linkedOk)
      onClose()
      return
    }
    setError(result.outcome === "wrong_code" || result.outcome === "too_many_attempts" ? copy.invalidCode : copy.linkFailed)
  }

  return (
    <div className="ds-chat-identity" role="group" aria-label={mode === "email" ? copy.emailTitle : copy.phoneTitle}>
      <div className="ds-chat-identity-head">
        <h4>{step === "request" ? (mode === "email" ? copy.emailTitle : copy.phoneTitle) : copy.codeTitle}</h4>
        <button type="button" className="ds-chat-link" onClick={onClose}>
          {copy.cancel}
        </button>
      </div>

      <p className="ds-chat-identity-help">{step === "request" ? (mode === "email" ? copy.emailHelp : copy.phoneHelp) : copy.codeHelp}</p>

      {step === "request" ? (
        <form
          className="ds-chat-identity-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (!busy && value.trim()) void request()
          }}
        >
          <input
            ref={firstField}
            className="ds-chat-input"
            type={mode === "email" ? "email" : "tel"}
            inputMode={mode === "email" ? "email" : "tel"}
            autoComplete={mode === "email" ? "email" : "tel"}
            placeholder={mode === "email" ? copy.emailPlaceholder : copy.phonePlaceholder}
            aria-label={mode === "email" ? copy.emailPlaceholder : copy.phonePlaceholder}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            dir="ltr"
          />
          <button type="submit" className="ds-chat-send" disabled={busy || !value.trim()}>
            {busy ? copy.working : copy.submit}
          </button>
        </form>
      ) : (
        <form
          className="ds-chat-identity-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (!busy && code.trim().length === 6) void confirm()
          }}
        >
          <input
            ref={firstField}
            className="ds-chat-input ds-chat-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder={copy.codePlaceholder}
            aria-label={copy.codeTitle}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            dir="ltr"
          />
          <button type="submit" className="ds-chat-send" disabled={busy || code.length !== 6}>
            {busy ? copy.working : copy.submit}
          </button>
        </form>
      )}

      {step === "code" && (
        <button
          type="button"
          className="ds-chat-link ds-chat-resend"
          disabled={busy || cooldown > 0}
          onClick={() => void request()}
        >
          {cooldown > 0 ? `${copy.resendIn} ${cooldown}s` : copy.resend}
        </button>
      )}

      {notice && !error && (
        <p className="ds-chat-note" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="ds-chat-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
