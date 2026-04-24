# Twilio Browser Dialer (local only)

A single-user, local-only desktop dialer built with Next.js App Router and the Twilio Voice JavaScript SDK. Pick a destination number, choose one of several verified caller IDs, and place the call from your laptop browser. Audio goes in and out through your laptop.

No database, no auth, no Docker, one repo.

## Stack

- Next.js (App Router) + TypeScript
- Next.js Route Handlers for server logic
- [`twilio`](https://www.npmjs.com/package/twilio) Node SDK (server)
- [`@twilio/voice-sdk`](https://www.npmjs.com/package/@twilio/voice-sdk) (browser)

## File map

```
app/
  layout.tsx
  page.tsx
  globals.css
  api/
    token/route.ts      # GET: issues a short-lived Voice access token
    voice/route.ts      # POST: returns TwiML that dials <Number> with your chosen callerId
components/
  Dialer.tsx            # Client UI (dropdown, input, keypad, call/hang up, status)
lib/
  callerIds.ts          # Your verified outbound caller IDs (edit this file)
  twilio.ts             # Env var loader + identity constant
.env.local.example
```

## 1. Twilio account setup

You'll need:

1. A Twilio account ([https://www.twilio.com/try-twilio](https://www.twilio.com/try-twilio))
2. An **API Key + Secret** (used to sign access tokens, not your Auth Token)
3. A **TwiML App SID** (pointer to your local `/api/voice` webhook)
4. Several **verified outbound caller IDs** (the numbers you want to show as caller ID)
5. A public tunnel to your laptop (ngrok, Cloudflare Tunnel, etc.) so Twilio can reach `/api/voice`

### 1a. Create an API Key + Secret

Twilio Console → **Account → API keys & tokens → Create API key**.

- Type: Standard
- Friendly name: anything (e.g. `local-dialer`)

Copy the `SK...` SID and the secret **once**. You cannot see the secret again.

### 1b. Verify each outbound caller ID

Twilio requires every number you want to use as caller ID to either be a Twilio number on your account **or** a verified external number.

Console → **Phone Numbers → Manage → Verified Caller IDs → Add a new Caller ID**.

Twilio will call or text that number and ask for a code. Do this once per number (Me / Wife / Mom / Office). Numbers you already own as Twilio numbers do not need verification.

All numbers must be in E.164 format: `+15555550123`.

### 1c. Start a public tunnel pointing at port 3000

Browser-based outbound calling works like this: the browser SDK connects to Twilio, then Twilio HTTP-POSTs your TwiML App's Voice URL to find out what to do. That URL must be reachable from the public internet — not `http://localhost:3000`.

Easiest option:

```bash
# in a separate terminal
ngrok http 3000
```

Copy the `https://<something>.ngrok.app` URL. You'll plug it into the TwiML App in the next step.

### 1d. Create the TwiML App

Console → **Voice → TwiML → TwiML Apps → Create new TwiML App**.

- Friendly name: `local-dialer`
- **Voice → Request URL**: `https://<your-tunnel>.ngrok.app/api/voice`
- Method: `HTTP POST`

Save. Copy the TwiML App SID (starts with `AP...`).

> If your tunnel URL changes (ngrok free tier rotates URLs on restart), edit the TwiML App's Request URL to match. The URL must resolve from the public internet while you're using the dialer.

## 2. Configure the app

```bash
cp .env.local.example .env.local
```

Fill in `.env.local`:

```
TWILIO_ACCOUNT_SID=AC...
TWILIO_API_KEY=SK...
TWILIO_API_SECRET=...
TWILIO_TWIML_APP_SID=AP...
# TWILIO_AUTH_TOKEN is optional; included for completeness
TWILIO_AUTH_TOKEN=...

# Comma-separated list of verified caller IDs: Label=+1555...
TWILIO_CALLER_IDS=Me=+15555550001,Wife=+15555550002,Mom=+15555550003,Office=+15555550004
```

`TWILIO_CALLER_IDS` is the server-side allowlist. `/api/voice` rejects any callerId not in it. Labels may not contain `=` or `,`; numbers must be E.164 (start with `+`).

## 3. Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app will:

1. Fetch a Voice access token from `/api/token`
2. Register a Twilio `Device` in the browser
3. Wait for you to enter a number, pick a caller ID, and hit **Call**
4. Grant microphone permission the first time

When you press **Call**, the browser passes `{ To, callerId }` to Twilio. Twilio POSTs your TwiML App's Voice URL (`/api/voice` through your tunnel). That route validates the caller ID against the allowlist and returns:

```xml
<Response>
  <Dial callerId="+15555550001" answerOnBridge="true">
    <Number>+15555550999</Number>
  </Dial>
</Response>
```

Twilio bridges you through. Audio is your laptop mic/speakers.

## Features

- Caller ID dropdown with friendly labels; last-used caller ID remembered in `localStorage`
- E.164 destination input
- On-screen keypad (typing digits while idle fills the input; while connected sends DTMF)
- Call / Hang Up
- Status badge: `idle`, `initializing`, `ready`, `connecting`, `ringing`, `connected`, `ended`, `failed`
- Recent numbers saved in `localStorage` (last 8)
- Clear inline error messages for token failures, mic issues, and call errors

## Twilio gotchas / edge cases

- **Verified caller IDs vs. Twilio numbers.** Numbers you've verified via the "Verified Caller IDs" page can be used as the `callerId` on an outbound `<Dial>`, but Twilio may still prepend a short "this call is from a verified number" message on some routes. Numbers you **own** on Twilio don't have this. If you want completely clean outbound audio, buy those numbers on Twilio instead of verifying external ones.
- **E.164 only.** `+1...` with country code. No dashes, spaces, or `(415)` formatting.
- **Tunnel URL must stay current.** If ngrok restarts and gives you a new URL, update the TwiML App's Request URL.
- **Trial accounts** can only call verified numbers and will play a trial message first. Upgrade to remove that.
- **STIR/SHAKEN / carrier caller-ID display.** Even with a verified caller ID, carriers may display "Spam Likely" or mark the call unverified on the receiving end. This is a carrier/industry behavior, not something the app can fix.
- **Browser microphone permission** is per-origin. If you deny it once, Chrome remembers — re-enable via the padlock icon at `localhost:3000`.
- **Token TTL** is 1 hour. The Dialer auto-refreshes via the `tokenWillExpire` event, but if you leave the tab open for days and come back, just reload.
- **No signature validation on `/api/voice`.** This is a deliberate simplification for local-only use. The route is only useful to Twilio (it just returns TwiML), and the caller-ID allowlist prevents misuse. If you ever expose this beyond localhost + a private tunnel, add `twilio.validateRequest`.

## Security notes

- Twilio secrets live only in `.env.local`, read server-side by Route Handlers. They never ship to the browser.
- Caller IDs are validated server-side on every call — the browser can't pick an arbitrary outbound number.
- There is no auth. Do not expose this app beyond your laptop + a personal tunnel.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `Missing environment variable: ...` on load | `.env.local` not filled in — restart `npm run dev` after editing |
| Status stuck on `initializing` | API Key/Secret wrong, or TwiML App SID wrong |
| Call fails immediately after "Call" | `/api/voice` not reachable from public internet — check tunnel URL in TwiML App |
| Call connects but no audio | Mic permission denied, or OS picked the wrong input device |
| `The selected caller ID is not allowed.` played | Number in `lib/callerIds.ts` doesn't match what the browser sent |
| Works once, then "token expired" | Reload the page; the auto-refresh handler will resume normally |
