# Phase 13 report — storefront chat widget

**Status: the widget ships and every acceptance line that can be proven from a browser was
proven against the live stack** (storefront `:3100`, agent API `:9200`, Medusa `:9100`, real
LLM). Two lines stay open and are named below: the email-OTP *confirm* leg (the code lands in a
real Gmail inbox a browser test cannot read) and the Phase 12 classifier defect the widget
inherits rather than fixes.

Nothing in `~/DrScent_AI` was touched beyond the two allowed items — see "Backend changes".

## What was built (storefront only)

```
src/components/chat-widget/
  ChatWidget.tsx      pill + panel shell: status, quick actions, focus trap, mobile sheet
  MessageBubble.tsx   text / product cards / chips / staff styling
  IdentityPanel.tsx   email OTP and WhatsApp-link steps, cooldown, human errors
  useChat.ts          session, SSE stream, idempotent send, reconnect, identity calls
  copy.ts             full EN + AR strings (no key exists in one language only)
  chat-widget.css     sc-tokens: surfaces, gold accents, logical properties, reduced motion
src/app/layout.tsx    mounts <ChatWidget> inside <CartProvider>
```

- **Floating pill** ("Chat with Dr. Scent" / "تحدث مع دكتور سينت"), bottom corner, RTL-aware via
  logical properties. Opening it does not send anything.
- **Panel** 400px on desktop, full-screen sheet under 720px with safe-area padding; header shows
  the consultant, a live status dot (AI / waiting / human / reconnecting), message list, typing
  indicator fed by the SSE `typing` event, composer, quick actions.
- **Session** created on first open, token in `localStorage`, resumed on reload and across pages;
  `POST /session` is re-sent with the current locale so replies follow the language switch.
- **Page context** (`path`, `productHandle`, `locale`, `market`, `currency`, `cartId`) travels with
  the session and every message; the API re-reads it server-side.
- **Structured replies**: product cards render image, title, price and an **Add to cart** button
  that calls the storefront's existing `quickAdd()` server action and opens the same cart drawer;
  chips send their own text.
- **Bilingual**: the widget follows the site's locale cookie. Arabic gets RTL layout, El Messiri
  through the existing font stack, Arabic chips and an Arabic greeting; times stay Western digits
  like the rest of the storefront's numerals.
- **Identity in-panel**: "Track my order" → email OTP (email → 6-digit code, resend with a
  cooldown); "Link WhatsApp" → phone → code. Errors are human sentences; a raw API code never
  reaches the customer.
- **Human handoff**: `WAITING_FOR_HUMAN` and `HUMAN_ACTIVE` show a banner and change the header
  status; staff replies arrive on the stream with a gold-edged bubble labelled "Dr. Scent team" /
  "فريق دكتور سينت".
- **Resilience**: SSE reconnect with exponential backoff (1s → 20s), history refetch on every
  `ready`, dedupe by message id, optimistic bubble reconciled with the server row, send disabled
  while in flight, connection strip + retry button.

## Acceptance — what was actually observed

| Brief | Evidence |
|---|---|
| Open widget on :3100, EN question, agent reply + product card from the stream | Sent "do you have oudy fabric spray?"; the panel rendered the answered bubble and 5 cards (`Oudy – Mini Fabric Spray 100 ml`, `AED 19.95`, image, Add to cart). Rows confirmed in PostgreSQL: `WEB\|INBOUND\|CUSTOMER` then `WEB\|OUTBOUND\|AI`. |
| Add to Cart from a card lands in the real cart drawer | Clicked the Oudy card's button → the storefront drawer opened with `(3 items)` including `Oudy – Mini Fabric Spray 100 ml · AED 19.95`. |
| Arabic: widget flips RTL, AR question gets AR reply | Switched the site header to العربية → `document.documentElement.dir = rtl`, pill "تحدث مع دكتور سينت", panel pinned to the left edge, Arabic chips; asked "هل عندكم عطر عودي؟" → Arabic answer quoting `19.95 درهم` with Arabic card titles. |
| Reload: history restored, no duplicates | Reloaded: 4 messages, 4 unique, 5 cards. |
| Shop → product navigation: session persists, page context updates | Navigated to `/product/oudy-mini-fabric-spray-100-ml`, history still present (6), sent a message; `WebSession.pageContext` then read `{"path":"/product/oudy-mini-fabric-spray-100-ml","productHandle":"oudy-mini-fabric-spray-100-ml","cartId":"cart_01MAW5…","market":"aed","currency":"aed"}`. |
| Email OTP completes in-panel | Request step → code step ("We sent a 6-digit code…", "Resend in 29s", notice "Code sent. Check your inbox (and spam)"). A wrong code produced the localized error "That code is not right. Check the six digits and try again." **Confirm-with-the-real-code not proven** (see Open). |
| Escalate → human reply appears as staff; AI silent while HUMAN_ACTIVE | Escalated via a message; `POST /conversations/:id/reply` (admin key, Arabic text) → the staff bubble + banner + "فريق دكتور سينت · معك الآن" appeared on the open stream; then a customer message was stored while the AI row count stayed 4 → 4. |
| API restart: reconnecting state, recovery without loss/duplication | Stopped the API (`launchctl stop`): the panel showed "Reconnecting…" while it was down and cleared when it returned; message count stayed 10, 10 unique. After recovery a new message was sent and landed exactly once (11 messages, 11 unique). |
| Storefront typecheck / lint / build | `tsc --noEmit` exit 0; `next build` exit 0 ("Compiled successfully", 81 pages). `npm run lint` reports **2 pre-existing errors** in `QuickView.tsx` and `WishButton.tsx` (untouched by this work) plus pre-existing warnings; the widget contributes none. |
| No backend changes beyond the two allowed items | See "Backend changes". |

## Open

1. **Email OTP confirm leg in the browser.** `SMTP_HOST` is a real Gmail mailbox, so the code the
   panel asks for cannot be read by a browser test. The request leg, the cooldown, the wrong-code
   path and the API's confirm endpoint are all exercised; the "type the real code → verified" step
   was proven at the API level in Phase 12 (`verify_phase12.sh`) but not from the UI.
   To close it: run the widget against a Mailpit catcher (`SMTP_HOST` unset) and read the code from
   `http://127.0.0.1:8025/api/v1/messages`.
2. **The classifier defect is inherited, not fixed.** A verified visitor asking about an order can
   still be escalated by the shared graph before the order tool runs (documented in
   `~/DrScent_AI/docs/PHASE12-REPORT.md`). The widget renders whatever the API decides and does
   not patch the agent — as instructed.
3. **`greeting` is only returned when a session is created.** A resumed session (reload, second
   visit) gets `greeting: null`, so the widget falls back to its own localized greeting copy in
   `copy.ts`. It reads correctly, but the copy now exists in two places; if the API starts
   returning the greeting on resume, the widget prefers the API's text automatically.
4. **Agent name on human replies.** The API exposes `senderType: AGENT` with no name, so staff
   bubbles are labelled "Dr. Scent team" rather than the colleague's name.
5. **"Continue on WhatsApp" is omitted** — the API and storefront config expose no number, and the
   brief says omit rather than invent one.
6. **API base default.** The brief suggests `http://localhost:9200`; the API binds `127.0.0.1`
   only, and `localhost` can resolve to `::1`, which would fail intermittently. The widget defaults
   to `http://127.0.0.1:9200` and honours `NEXT_PUBLIC_WEBCHAT_API_URL` — set it per environment.
   The storefront has no `.env.example`; the variable is documented here and in the code comment.

## Backend changes (the only ones)

1. **Reverted** the unauthorised routing change in `packages/ai/src/agent/customer-service.graph.ts`
   (`route()` is back to `if (c.requiresHuman) return 'escalate';`) and the prompt wording in
   `packages/ai/src/agent/prompts.ts` (classifier sentence, "Email verified" line, the WEB order
   instruction). `AgentResult.factCount` / `factsKind` were kept: they are observability only and
   the Phase 12 journal reads them.
2. **Kept #4**: Medusa amounts are major units — `formatMajorUnits()` in
   `packages/shared/src/money.ts`, used by `commerce.service.ts`, with
   `packages/shared/src/money.test.ts` (3 new tests; `npm test` = 13/13).
3. **Kept #1**: web `verified = ACTIVE || emailVerified` in `agent.service.ts`.
4. `docs/PHASE12-REPORT.md` written with the true **34/35** run.

There is no git repository in either project, so a `git diff --stat` is not available; this list is
the change set. Everything else in this phase is confined to `~/dr-scent-web`.


---

# Revision — Golden Collections interaction pattern

The first build read as a support widget (corner pill, greeting + service chips). This revision
makes it a **shopping assistant**, matching the reference's interaction pattern in Dr. Scent
branding (no reference copy, assets or code used).

## What changed

| Before | Now |
|---|---|
| Corner pill "Chat with Dr. Scent" | **Delayed bottom-centre pill** with a sparkle, "Shop Best Sellers" / "تسوّق الأكثر مبيعاً", appears after 4 s, dismissible (session-scoped), hidden on `/cart` so it never covers checkout |
| Panel opened empty with a greeting | Opening the panel **auto-sends the best-sellers question**, shown as the visitor's own first message, so the first thing on screen is products |
| Track order / Link WhatsApp as header toggles | Moved into a **kebab menu** (Track order · Link WhatsApp · Talk to a human); the main surface is shopping only |
| Vertical list of small cards | **Horizontal snap-scrolling row** of tall cards (image, title, price, Add to cart), out-of-stock badge, monogram fallback |
| Service-led starter chips from the API | **Shopping-led starter chips** (UI copy), each mapping a short label to a sentence the catalogue can answer |
| Typing only when the API said so | **Typing immediately on send** plus the optimistic bubble; the indicator clears when the reply lands |

## The one real gap, and how the UI stays honest about it

The frozen API has **no "best sellers" concept**: product lookup is a keyword `q` over the Medusa
catalogue, so the literal prompt "Shop best sellers" matches nothing and escalates. Proven
against the live store (cards returned per phrase):

| Phrase | Cards |
|---|---|
| `what are your best selling fabric sprays?` (EN) · `ما أكثر معطرات الأقمشة مبيعاً؟` (AR) | 5 · 5 |
| `what are your best selling diffuser?` · `ما أكثر أجهزة تعطير مبيعاً؟` | 5 · 5 |
| `what are your best selling aroma oils?` · `ما أكثر الزيوت العطرية مبيعاً؟` | 5 · 1 |
| `what are your best selling gift sets?` · `ما أكثر أطقم الهدايا مبيعاً؟` | 2 · 2 |
| `show me your best sellers` · `popular diffuser` · `what are today's offers?` | 0 · 0 · 0 |

So the pill and the chips keep the shopping **labels** while sending a phrase the catalogue
answers — `copy.ts` stores `{ label, prompt }` for exactly this reason. "Today's offers" was
dropped from the chip set because no offer concept exists to answer it. A curated best-seller or
offers endpoint is the missing backend piece; the widget does not fake it.

## Proven in the browser (localhost:3100, live API)

- Pill absent at 2 s, present bottom-centre at ~6 s ("Shop Best Sellers", sparkle, dismiss ×).
- Click → panel opens, the best-sellers question is auto-sent as the visitor's bubble, the agent
  answers and **5 cards render in a horizontal row** (`Address / Amber / Beauty / Black Orchid /
  Brown Sugar – Mini Fabric Spray 100 ml`, `AED 19.95`).
- **Add to cart** from a card → the real drawer opens with `Address – Mini Fabric Spray 100 ml`,
  qty 2, `AED 39.90`.
- **Chip tap** ("Is it in stock?") → sent, answered, and the reply carries its own card row.
- **Arabic first run**: pill "تسوّق الأكثر مبيعاً", auto-sent `ما أكثر معطرات الأقمشة مبيعاً؟`,
  Arabic answer, 5 cards with Arabic buttons ("أضف للسلة"), Arabic chips, panel pinned left (RTL).
- **Menu**: `تتبع طلبي · ربط واتساب · التحدث مع موظف` — Track order opens the email-OTP panel in AR.
- **/cart** shows no pill; **/shop** shows it again. Composer, typing and cards survive navigation.

## Still open

1. Card **titles** come from the admin catalogue and stay English inside an Arabic UI (the PDP
  localises them through Medusa translations; the chat cards use the admin product title). A
  backend/translation change, not a UI one.
2. The email-OTP **confirm** leg is still proven at the API level only (real Gmail inbox).
3. The Phase 12 classifier defect remains inherited: an order question from a verified visitor can
  still escalate (see `~/DrScent_AI/docs/PHASE12-REPORT.md`).
