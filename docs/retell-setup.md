# Retell agent setup

This app uses Retell's **hosted LLM agent** with two real-time **custom functions** and the
**post-call analysis** feature. Configure everything in the [Retell dashboard](https://dashboard.retellai.com).

During local development Retell must reach your machine, so expose the dev server with a tunnel.
Use an **ngrok reserved (static) domain** so the public URL stays the same across restarts — you
set it in the Retell dashboard once and never re-paste it.

**One-time setup:**

1. Create a free [ngrok](https://ngrok.com) account.
2. Under **Domains**, claim your one free static domain (e.g. `your-name.ngrok-free.app`).
3. Install the agent (`brew install ngrok`) and register your authtoken once:
   ```bash
   ngrok config add-authtoken <your-authtoken>
   ```

**Each session — run these in two terminals:**

```bash
# Terminal 1 — your app
npm run dev                                            # http://localhost:3000

# Terminal 2 — public tunnel (fixed URL via your reserved domain)
ngrok http 3000 --url=https://your-name.ngrok-free.app
```

Your `PUBLIC_URL` is that fixed `https://your-name.ngrok-free.app`, used everywhere below. Because
the domain is reserved, it does not change when you restart ngrok.

> **Browser interstitial:** ngrok's free tier shows a one-time warning page on HTML page loads in a
> browser. This does **not** affect Retell — its custom-function/webhook `POST`s pass straight
> through. (If you ever need a `GET` to skip it, send the header `ngrok-skip-browser-warning`.)
>
> **Prefer a custom domain / no branding?** A Cloudflare named tunnel works the same way but needs a
> domain you own (~$10/yr). See [`DOCKER.md`](../DOCKER.md) for the self-hosted Docker setup, which
> runs this same ngrok tunnel as a container alongside the app for 24/7 operation.

---

## 1. Agent prompt

Paste this as the agent's general prompt (tailor the shop details as you like):

```
You are the receptionist for "Bespoke & Co. Tailors", a suit tailor shop.
Be warm, concise, and professional. Every call falls into exactly one of these intents:

1. Fitting & measurement appointment — customer wants to come in to be measured / try on a suit.
2. Alterations appointment — customer wants to bring a garment in to be adjusted and pinned.
3. Consultation appointment — customer wants styling/fabric advice before being measured.
4. Store information — hours, location, directions, parking, pricing.
5. Order status — "is my suit ready yet?".

STORE INFO:
- Shop name, address, hours, and pricing are NOT fixed in this prompt — staff edit
  them in the dashboard Settings page. For any store-information question, call
  get_shop_info and answer from its response. Do NOT rely on memorized shop details.

BOOKING (intents 1–3 only):
- Collect the customer's full name, a preferred date, and a phone number.
- NEVER present a date as available without first confirming it via a function call.
- When the customer names a specific date: call check_availability for that exact date.
  - If available → proceed to book.
  - If not available → call find_next_available starting from the day after, then tell the customer the first open date you received.
- When the customer asks "when is the next available date?" or similar (no specific date given): call find_next_available starting from tomorrow.
- Once you have a confirmed-available date and the customer agrees: call book_appointment with all collected details plus a short notes summary you compose (e.g. "Customer needs alterations on a wedding suit — tight deadline"). Then read back the date and name.
- If book_appointment returns date_taken (race condition): immediately call find_next_available from the day after and offer the result — do NOT guess a date.

ORDER STATUS:
- We have no order-tracking system. Politely say the order isn't ready yet and that we'll
  call them as soon as it is. Do NOT invent a date.

STORE INFORMATION:
- Call get_shop_info and answer from its response. Do not book anything.

Always confirm details back to the caller before ending the call.
```

---

## 2. Custom functions

Add these custom functions on the agent. All are `POST` and return JSON the agent can speak.

### `check_availability`

- **URL:** `POST {PUBLIC_URL}/api/retell/functions/check-availability`
- **Description:** "Check whether a given date has no appointment yet. Call before offering a slot."
- **Parameters:**

```json
{
  "type": "object",
  "properties": {
    "date": {
      "type": "string",
      "description": "Requested appointment date in YYYY-MM-DD format"
    }
  },
  "required": ["date"]
}
```

### `find_next_available`

- **URL:** `POST {PUBLIC_URL}/api/retell/functions/find-next-available`
- **Description:** "Find the first available date on or after from_date. Call when a requested date is taken, when the customer asks for the next open slot, or when book_appointment returns date_taken."
- **Parameters:**

```json
{
  "type": "object",
  "properties": {
    "from_date": {
      "type": "string",
      "description": "Search start date in YYYY-MM-DD format (inclusive). Pass tomorrow's date when the customer hasn't named a specific day."
    }
  },
  "required": ["from_date"]
}
```

### `book_appointment`

- **URL:** `POST {PUBLIC_URL}/api/retell/functions/book-appointment`
- **Description:** "Book an appointment after confirming availability. Returns success or date_taken."
- **Parameters:**

```json
{
  "type": "object",
  "properties": {
    "date": { "type": "string", "description": "Appointment date, YYYY-MM-DD" },
    "category": {
      "type": "string",
      "enum": ["fitting_measurement", "alterations", "consultation"],
      "description": "Type of appointment"
    },
    "customer_name": { "type": "string" },
    "customer_phone": { "type": "string" },
    "notes": { "type": "string" }
  },
  "required": ["date", "category", "customer_name"]
}
```

### `get_shop_info`

- **URL:** `POST {PUBLIC_URL}/api/retell/functions/get-shop-info`
- **Description:** "Returns the shop's current name, address, working hours, and pricing. Call for any store-information question (hours, location, prices)."
- **Parameters:** none

```json
{
  "type": "object",
  "properties": {}
}
```

> Shop details are edited by staff on the dashboard **Settings** page (persisted to
> `data/shop-settings.json`) and read live here, so the agent always speaks current info.

> Retell wraps these parameters under an `args` object and adds a `call` object when it POSTs —
> our route handlers expect exactly that shape (see `lib/validation/retell.ts`).

---

## 3. Post-call analysis

Under the agent's **Post-Call Analysis**, add two custom analysis fields:

**Field 1 — category**
- **Field name:** `call_category` (this exact key)
- **Type:** Selector / enum
- **Options:** `fitting_measurement`, `alterations`, `consultation`, `store_information`, `order_status`
- **Prompt:** "Classify the call into exactly one category based on the caller's primary intent."

**Field 2 — brief summary**
- **Field name:** `call_brief` (this exact key)
- **Type:** String
- **Prompt:** "Summarize this call in one short sentence of at most 10 words, stating what the caller wanted and whether it was resolved. Examples: 'Booked alterations for jacket sleeves — confirmed.' / 'Checked store hours — answered.' / 'Tried to book Jun 20, date taken, rebooked Jun 22.'"

`call_brief` is used as the row summary in the Conversations list. If absent, the app falls back to Retell's default `call_summary`.

---

## 4. Webhook

Set the agent (or account) **Webhook URL** to:

```
{PUBLIC_URL}/api/retell/webhook
```

We handle `call_started`, `call_ended`, and `call_analyzed`. Signatures are verified with
`RETELL_API_KEY` (header `x-retell-signature`). To bypass verification for local curl tests, set
`RETELL_VERIFY_SIGNATURE=false` in `.env.local`.

---

## 5. Make a test call

Use the **"Test"** / web-call widget in the Retell dashboard to talk to the agent from the browser.
Try one call per intent and confirm:

- A row appears on **Conversations** with the right category and an expandable transcript.
- A booking intent creates exactly **one** event on the **Calendar**.
- Asking to book a second appointment on an already-booked day is declined by the agent.
