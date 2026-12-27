"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/**
 * The browser side of the Phase 12 webchat API.
 *
 * Rules this hook keeps:
 *   · the token is the only credential, and it lives in localStorage (the API hashes it at rest);
 *   · tenant, customer and conversation are never sent — the API derives them from the token;
 *   · every server message is deduped by id, so a reconnect or a resent POST cannot duplicate a bubble;
 *   · the stream is the transport, the REST endpoints are the source of truth after a reconnect.
 */

const API_BASE = (process.env.NEXT_PUBLIC_WEBCHAT_API_URL ?? "http://127.0.0.1:9200").replace(/\/+$/, "")
const TOKEN_KEY = "drscent_chat_token"
const MAX_MESSAGES = 200
const MAX_BACKOFF_MS = 20_000

export type ChatVariant = {
  id: string
  title: string
  price: string
  /** Numeric price for the live qty total, when the API sent it. */
  amount?: number | null
  currency: string
  inStock: boolean
  sku?: string | null
}

export type ChatCard = {
  title: string
  handle: string
  price: string
  currency: string
  imageUrl: string | null
  variantId: string | null
  url: string | null
  inStock: boolean
  /** Every purchasable option (Phase 15): a card with more than one opens the in-chat picker. */
  variants?: ChatVariant[]
}

export type ChatMessage = {
  id: string
  direction: "INBOUND" | "OUTBOUND"
  senderType: "CUSTOMER" | "AI" | "AGENT" | "SYSTEM"
  body: string | null
  createdAt: string
  cards?: ChatCard[]
  chips?: string[]
  /** Local-only: not yet acknowledged by the API. */
  pending?: boolean
  /** Local-only: the POST failed, the visitor can retry by sending again. */
  failed?: boolean
  /** Local-only: the idempotency key, used to reconcile the optimistic bubble. */
  clientMessageId?: string
}

export type ChatStatus = "NEW" | "AI_ACTIVE" | "WAITING_FOR_CUSTOMER" | "WAITING_FOR_HUMAN" | "HUMAN_ACTIVE" | "RESOLVED" | "CLOSED"
export type ChatConnection = "idle" | "connecting" | "open" | "reconnecting" | "error"
export type ChatIdentity = { linked: boolean; emailVerified: boolean; email: string | null }

type SessionResponse = {
  sessionId: string
  token?: string
  conversationId: string
  locale: "en" | "ar"
  status: ChatStatus
  greeting: string | null
  chips: string[]
  history: ChatMessage[]
  identity: ChatIdentity
  expiresAt: string
}

export type ChatContext = {
  locale: "en" | "ar"
  market?: string | null
  currency?: string | null
  cartId?: string | null
  path: string
  productHandle?: string | null
}

export type OtpResult = { ok: boolean; message: string; outcome?: string }

export function useChat(context: ChatContext) {
  const [token, setToken] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [status, setStatus] = useState<ChatStatus>("NEW")
  const [identity, setIdentity] = useState<ChatIdentity>({ linked: false, emailVerified: false, email: null })
  const [chips, setChips] = useState<string[]>([])
  /** The API's greeting (create only); the widget falls back to its own copy on resume. */
  const [greeting, setGreeting] = useState<string | null>(null)
  const [typing, setTyping] = useState(false)
  const [connection, setConnection] = useState<ChatConnection>("idle")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tokenRef = useRef<string | null>(null)
  /** Mirror of `messages` for callbacks that must not re-subscribe the stream on every frame. */
  const messagesRef = useRef<ChatMessage[]>([])
  const contextRef = useRef(context)
  const startedRef = useRef(false)
  const backoffRef = useRef(0)
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [streamNonce, setStreamNonce] = useState(0)

  // Refs are written in effects, never during render (react-hooks/refs).
  useEffect(() => {
    messagesRef.current = messages
  }, [messages])
  useEffect(() => {
    contextRef.current = context
  }, [context])
  useEffect(() => {
    tokenRef.current = token
  }, [token])

  /** Page context the API stores and re-reads at reply time. Never identity-bearing. */
  const pageContext = useCallback(() => {
    const c = contextRef.current
    return {
      path: c.path,
      ...(c.productHandle ? { productHandle: c.productHandle } : {}),
      ...(c.market ? { market: c.market } : {}),
      ...(c.currency ? { currency: c.currency } : {}),
      ...(c.cartId ? { cartId: c.cartId } : {}),
    }
  }, [])

  const mergeMessage = useCallback((incoming: ChatMessage) => {
    if (incoming.senderType !== "CUSTOMER") setTyping(false)
    setMessages((prev) => {
      const byId = prev.findIndex((m) => m.id === incoming.id)
      if (byId >= 0) {
        const next = [...prev]
        next[byId] = { ...incoming, clientMessageId: prev[byId]?.clientMessageId }
        return next
      }
      // The stream can beat the POST response: adopt the optimistic bubble instead of doubling it.
      if (incoming.senderType === "CUSTOMER") {
        const pending = prev.findIndex((m) => m.pending && m.body === incoming.body && m.senderType === "CUSTOMER")
        if (pending >= 0) {
          const next = [...prev]
          next[pending] = { ...incoming, clientMessageId: prev[pending]?.clientMessageId }
          return next.slice(-MAX_MESSAGES)
        }
      }
      return [...prev, incoming].slice(-MAX_MESSAGES)
    })
  }, [])

  /** POST /session — creates with no token, resumes (and refreshes locale/context) with one. */
  const start = useCallback(async () => {
    if (startedRef.current) return
    startedRef.current = true
    setConnection("connecting")
    setError(null)

    const stored = typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_KEY) : null
    const c = contextRef.current
    try {
      const res = await fetch(`${API_BASE}/api/v1/webchat/session`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locale: c.locale,
          ...(stored ? { token: stored } : {}),
          ...(c.market ? { market: c.market } : {}),
          ...(c.cartId ? { cartId: c.cartId } : {}),
          pageContext: pageContext(),
        }),
      })
      if (!res.ok) throw new Error(`session ${res.status}`)
      const data = (await res.json()) as SessionResponse
      // Create returns a new token; resume returns none, so the stored one is the live credential.
      // (Missing this made every message after a reload silently unsendable.)
      const effective = data.token ?? stored
      if (effective) {
        if (data.token) window.localStorage.setItem(TOKEN_KEY, data.token)
        setToken(effective)
        tokenRef.current = effective
      }
      setStatus(data.status)
      setIdentity(data.identity ?? { linked: false, emailVerified: false, email: null })
      setChips(data.chips ?? [])
      if (data.greeting) setGreeting(data.greeting)
      setMessages((data.history ?? []).slice(-MAX_MESSAGES))
    } catch {
      startedRef.current = false
      setConnection("error")
      setError("session")
    }
  }, [pageContext])

  const refetchHistory = useCallback(async () => {
    const t = tokenRef.current
    if (!t) return
    try {
      const res = await fetch(`${API_BASE}/api/v1/webchat/session`, { headers: { authorization: `Bearer ${t}` } })
      if (res.status === 401) {
        // Token expired or was revoked: forget it and start clean.
        window.localStorage.removeItem(TOKEN_KEY)
        setToken(null)
        tokenRef.current = null
        startedRef.current = false
        return
      }
      if (!res.ok) return
      const data = (await res.json()) as SessionResponse
      setStatus(data.status)
      setIdentity(data.identity ?? { linked: false, emailVerified: false, email: null })
      setChips(data.chips ?? [])
      setMessages((prev) => {
        // Server rows win; an in-flight or failed bubble the server has not stored yet is kept.
        const merged: ChatMessage[] = [...data.history]
        for (const local of prev) {
          if (!local.pending && !local.failed) continue
          const stored = merged.some((m) => m.id === local.id || (m.senderType === "CUSTOMER" && m.body === local.body))
          if (!stored) merged.push(local)
        }
        // An empty thread keeps whatever is in flight and nothing else: the panel renders its own
        // greeting (with the session's chips) while there is no history to show.
        return merged.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-MAX_MESSAGES)
      })
    } catch {
      /* the stream will retry; a failed history refresh must not clear the panel */
    }
  }, [])

  // ---- SSE with backoff + history refetch on (re)connect ---------------------
  useEffect(() => {
    if (!token) return
    let closed = false
    let source: EventSource | null = null

    const open = () => {
      if (closed) return
      const lastReal = [...messagesRef.current].reverse().find((m) => !m.id.startsWith("local-") && m.id !== "greeting")
      const query = new URLSearchParams({ token })
      if (lastReal && /^[0-9a-f-]{36}$/i.test(lastReal.id)) query.set("after", lastReal.id)
      source = new EventSource(`${API_BASE}/api/v1/webchat/stream?${query.toString()}`)

      source.addEventListener("ready", () => {
        backoffRef.current = 0
        setConnection("open")
        setError(null)
        void refetchHistory()
      })
      source.addEventListener("message", (event) => {
        try {
          mergeMessage(JSON.parse((event as MessageEvent).data) as ChatMessage)
        } catch {
          /* a malformed frame must not break the panel */
        }
      })
      source.addEventListener("status", (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { status: ChatStatus }
          setStatus(data.status)
        } catch {
          /* ignore */
        }
      })
      source.addEventListener("typing", (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { on: boolean }
          setTyping(Boolean(data.on))
        } catch {
          /* ignore */
        }
      })
      source.onerror = () => {
        if (closed) return
        source?.close()
        setConnection((c) => (c === "open" ? "reconnecting" : "error"))
        const delay = Math.min(MAX_BACKOFF_MS, 1_000 * 2 ** backoffRef.current)
        backoffRef.current += 1
        retryTimer.current = setTimeout(open, delay)
      }
    }

    open()
    return () => {
      closed = true
      source?.close()
      if (retryTimer.current) clearTimeout(retryTimer.current)
    }
    // `streamNonce` re-creates the source after an explicit retry. Nothing else may: a new
    // EventSource per message would reconnect on every turn.
  }, [token, streamNonce, mergeMessage, refetchHistory])

  /** Reload locale: the session stays, the API updates its stored locale so replies follow. */
  useEffect(() => {
    const t = tokenRef.current
    if (!t) return
    void fetch(`${API_BASE}/api/v1/webchat/session`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: t, locale: context.locale, pageContext: pageContext() }),
    }).catch(() => undefined)
    // Only the locale should trigger this; context changes ride along with the next message.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.locale])

  const send = useCallback(
    async (text: string) => {
      const value = text.trim()
      if (!value) return
      const t = tokenRef.current
      if (!t) return
      const clientMessageId = crypto.randomUUID()
      const optimistic: ChatMessage = {
        id: `local-${clientMessageId}`,
        direction: "INBOUND",
        senderType: "CUSTOMER",
        body: value,
        createdAt: new Date().toISOString(),
        pending: true,
        clientMessageId,
      }
      setMessages((prev) => [...prev, optimistic].slice(-MAX_MESSAGES))
      setSending(true)
      setError(null)
      // Immediate feedback: the bubble is optimistic and the consultant is "typing" before any
      // network round-trip, which is what makes the panel feel instant.
      setTyping(true)
      try {
        const res = await fetch(`${API_BASE}/api/v1/webchat/messages`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${t}` },
          body: JSON.stringify({ clientMessageId, text: value, pageContext: pageContext() }),
        })
        if (!res.ok) throw new Error(`send ${res.status}`)
        const data = (await res.json()) as { messageId: string; status: ChatStatus }
        setMessages((prev) => {
          const already = prev.some((m) => m.id === data.messageId)
          return prev
            .filter((m) => !(already && m.clientMessageId === clientMessageId))
            .map((m) =>
              m.clientMessageId === clientMessageId ? { ...m, id: data.messageId, pending: false } : m,
            )
        })
      } catch {
        setMessages((prev) =>
          prev.map((m) => (m.clientMessageId === clientMessageId ? { ...m, pending: false, failed: true } : m)),
        )
        setTyping(false)
        setError("send")
      } finally {
        setSending(false)
      }
    },
    [pageContext],
  )

  const retry = useCallback(() => {
    setError(null)
    backoffRef.current = 0
    setStreamNonce((n) => n + 1)
    if (!tokenRef.current) {
      startedRef.current = false
      void start()
    }
  }, [start])

  // ---- identity flows --------------------------------------------------------
  const post = useCallback(async (path: string, body: unknown): Promise<{ status: number; data: Record<string, unknown> }> => {
    const t = tokenRef.current
    const res = await fetch(`${API_BASE}/api/v1/webchat/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) },
      body: JSON.stringify(body),
    })
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    return { status: res.status, data }
  }, [])

  const startEmail = useCallback(
    async (email: string): Promise<OtpResult> => {
      try {
        const { status: code, data } = await post("verify/email", { email })
        if (code === 202 || code === 200) return { ok: true, message: String(data.message ?? ""), outcome: "sent" }
        return { ok: false, message: String(data.message ?? "") || "email", outcome: String(data.code ?? code) }
      } catch {
        return { ok: false, message: "network", outcome: "network" }
      }
    },
    [post],
  )

  const confirmEmail = useCallback(
    async (code: string): Promise<OtpResult> => {
      try {
        const { status: http, data } = await post("verify/email/confirm", { code })
        const verified = Boolean(data.emailVerified)
        if (verified) {
          setIdentity((i) => ({ ...i, emailVerified: true, email: i.email }))
          void refetchHistory()
        }
        return { ok: http === 200 && verified, message: "", outcome: String(data.outcome ?? http) }
      } catch {
        return { ok: false, message: "network", outcome: "network" }
      }
    },
    [post, refetchHistory],
  )

  const startPhone = useCallback(
    async (phoneNumber: string): Promise<OtpResult> => {
      try {
        const { status: http, data } = await post("link/phone", { phoneNumber })
        if (http === 202 || http === 200) return { ok: true, message: String(data.message ?? ""), outcome: "sent" }
        return { ok: false, message: String(data.message ?? ""), outcome: String(data.code ?? http) }
      } catch {
        return { ok: false, message: "network", outcome: "network" }
      }
    },
    [post],
  )

  const confirmPhone = useCallback(
    async (code: string): Promise<OtpResult> => {
      try {
        const { status: http, data } = await post("link/phone/confirm", { code })
        const linked = Boolean(data.linked)
        if (linked) {
          setIdentity((i) => ({ ...i, linked: true }))
          void refetchHistory()
        }
        return { ok: http === 200 && linked, message: "", outcome: String(data.outcome ?? http) }
      } catch {
        return { ok: false, message: "network", outcome: "network" }
      }
    },
    [post, refetchHistory],
  )

  return {
    started: Boolean(token),
    messages,
    status,
    identity,
    chips,
    greeting,
    typing,
    connection,
    sending,
    error,
    start,
    send,
    retry,
    startEmail,
    confirmEmail,
    startPhone,
    confirmPhone,
  }
}
