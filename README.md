# Browser Dialer

Make phone calls from your computer. This little app turns your web browser into a
phone: type a number, pick which of your phone numbers should show up as the caller
ID, and click **Call**. You talk and listen through your computer's microphone and
speakers.

It runs entirely on your own computer — there's no website to sign up for, no app to
install on your phone, and nothing is shared with anyone else.

> **Heads up:** This is a hands-on project. You'll spend about 30 minutes doing
> one-time setup: making a free Twilio account (Twilio is the service that actually
> connects the calls), copying a few codes into a settings file, and installing two
> free tools. After that, starting the dialer takes about 15 seconds. This guide
> walks you through every step — you don't need to be a programmer, just willing to
> copy, paste, and follow along.

---

## What you'll need

1. **A computer** (Mac or Windows) with about 30 minutes.
2. **A free Twilio account.** Twilio is the phone company behind the scenes that
   places the actual calls. Sign up at
   [twilio.com/try-twilio](https://www.twilio.com/try-twilio).
3. **Two free tools installed** (instructions below):
   - **Node.js** — runs the app.
   - **ngrok** — safely connects Twilio to the app on your computer.

You'll also spend a little bit of money on calls — Twilio charges roughly a penny a
minute for U.S. calls. A trial account gives you free credit to start.

---

## Part 1 — Install the two free tools

### Install Node.js

1. Go to [nodejs.org](https://nodejs.org).
2. Download the version labeled **LTS** (the recommended one).
3. Open the downloaded file and click through the installer with the default options.

### Install ngrok

ngrok creates a secure, temporary web address that lets Twilio reach the app running
on your computer.

1. Go to [ngrok.com/download](https://ngrok.com/download) and follow the instructions
   for your computer. (On a Mac, the easiest way is to install
   [Homebrew](https://brew.sh) first, then run `brew install ngrok` in the Terminal.)
2. Make a free ngrok account, then run the one-time setup command they show you on
   their dashboard (it looks like `ngrok config add-authtoken ...`). This connects
   ngrok to your account.

> **What's a Terminal?** It's an app that lets you type commands to your computer.
> On a Mac, open **Terminal** (find it with Spotlight search — press `Cmd+Space` and
> type "Terminal"). On Windows, open **PowerShell** from the Start menu. You'll paste
> a few commands into it during setup.

---

## Part 2 — Set up your Twilio account

Everything here happens on Twilio's website (the "Console") after you log in. Keep a
blank note open — you'll be copying **four codes** into it as you go.

### 2a. Get your Account SID

On the main Console dashboard, find **Account SID**. It starts with `AC`. Copy it into
your note.

### 2b. Create an API Key and Secret

These are like a special username and password the app uses to prove it's allowed to
make calls.

1. In the Console, go to **Account → API keys & tokens → Create API key**.
2. Give it any name (for example, `dialer`), leave the type as **Standard**, and
   create it.
3. You'll see an **SID** (starts with `SK`) and a **Secret**. Copy **both** into your
   note now — Twilio only shows the Secret once and you can't get it back later.

### 2c. Verify the phone numbers you want to call *from*

Twilio won't let you show just any number as your caller ID — you have to prove you
own it first. Do this for each number you'd like calls to appear to come from (your
cell, a home line, etc.).

1. Go to **Phone Numbers → Manage → Verified Caller IDs → Add a new Caller ID**.
2. Type the number, and Twilio will call or text it with a code. Enter the code.
3. Repeat for each number you want to use.

Write these numbers down in the format `+1` followed by the 10 digits, no spaces or
dashes — for example `+15551234567`.

### 2d. Create a "TwiML App"

This is just a small setting on Twilio that points to your dialer. Don't overthink the
name.

1. Go to **Voice → TwiML → TwiML Apps → Create new TwiML App**.
2. **Friendly name:** `dialer`
3. **Voice → Request URL:** type `https://example.com/api/voice` for now. (This is a
   temporary placeholder — the app updates it to the real address automatically every
   time you start it, so you never have to touch this again.)
4. **Method:** leave it as `HTTP POST`.
5. Save, then copy the **TwiML App SID** (starts with `AP`) into your note.

You should now have **four codes** in your note: the Account SID (`AC…`), the API Key
SID (`SK…`), the API Secret, and the TwiML App SID (`AP…`).

---

## Part 3 — Get the app onto your computer

1. Download this project as a folder (if you were given a `.zip`, unzip it).
2. Open your Terminal and move into the project folder. The easiest way: type `cd `
   (with a space), then drag the project folder onto the Terminal window and press
   **Enter**.
3. Install the app's building blocks by pasting this and pressing **Enter**:

   ```bash
   npm install
   ```

   This takes a minute the first time. It's done when you get your cursor back.

---

## Part 4 — Enter your codes

The app reads your Twilio codes from a settings file named `.env.local`.

1. In the project folder there's an example file called `.env.local.example`. Make a
   copy of it named `.env.local`. In the Terminal you can do this in one step:

   ```bash
   cp .env.local.example .env.local
   ```

2. Open the new `.env.local` file in any text editor (TextEdit on Mac, Notepad on
   Windows work fine) and fill in the four codes from your note, plus your caller ID
   numbers:

   ```
   TWILIO_ACCOUNT_SID=AC...        (your Account SID)
   TWILIO_API_KEY=SK...            (your API Key SID)
   TWILIO_API_SECRET=...           (your API Secret)
   TWILIO_TWIML_APP_SID=AP...      (your TwiML App SID)
   TWILIO_AUTH_TOKEN=...           (found on the Console dashboard, next to Account SID)

   TWILIO_CALLER_IDS=Home=+15551234567,Cell=+15559876543
   ```

3. That last line, `TWILIO_CALLER_IDS`, is your list of caller IDs. Give each number a
   short label and use the numbers you verified in step 2c. The format is
   `Label=+number`, separated by commas. For example:

   ```
   TWILIO_CALLER_IDS=Home=+15551234567,Cell=+15559876543,Work=+15551112222
   ```

   Only use numbers you actually verified in step 2c — an unverified number won't
   work.

4. Save the file.

---

## Part 5 — Make a call!

You'll start **two things**: ngrok, then the dialer. Use two separate Terminal
windows.

**In the first Terminal window**, start ngrok:

```bash
ngrok http 3000
```

Leave this window open and running. (You'll see a status screen — that's normal.)

**In the second Terminal window** (moved into the project folder like in Part 3),
start the dialer:

```bash
npm run dev
```

The app automatically tells Twilio the correct web address on startup, so you never
have to copy any URLs by hand. When it says it's ready, open your web browser and go
to:

**[http://localhost:3000](http://localhost:3000)**

You'll see the dialer. The first time, your browser will ask permission to use your
microphone — click **Allow**. Then:

1. Pick a caller ID from the dropdown.
2. Type the number you want to call (with `+1` and the area code).
3. Click **Call**.

To stop everything when you're done, click into each Terminal window and press
`Ctrl+C`.

> **Next time you use it:** just repeat Part 5 — start ngrok, run `npm run dev`, open
> the browser. The setup in Parts 1–4 is one-time only.

---

## If something goes wrong

| What you see | What it usually means |
| --- | --- |
| A message about a "Missing environment variable" | A code is missing from `.env.local`. Double-check all five lines are filled in, save the file, and restart `npm run dev`. |
| The status never leaves "initializing" | One of your codes (API Key, Secret, or TwiML App SID) is wrong. Re-copy them from Twilio. |
| A spoken message says "caller ID is not allowed" | The number you picked isn't in your `TWILIO_CALLER_IDS` list, or wasn't verified on Twilio. |
| The call connects but you hear a busy signal, then it ends | The number you called is refusing the call (busy, Do Not Disturb, or blocking unknown callers). Try calling a different number to confirm the dialer itself works — a toll-free line is a good test. |
| The call fails the instant you click Call | Make sure the **ngrok** window is still running. The dialer needs it open the whole time. |
| The call connects but there's no sound | Your browser may not have microphone permission, or your computer picked the wrong microphone. Check the padlock icon in your browser's address bar. |

**Good to know:** ngrok's free web address changes every time you restart it. That
used to mean re-editing a setting on Twilio by hand — but this app updates it for you
automatically each time you run `npm run dev`, so you can ignore it.

---

## A few things worth knowing

- **"Spam Likely" on the other end.** Even with a verified caller ID, phone carriers
  sometimes label calls from internet phone services as "Spam Likely" or show them as
  unverified. That's the phone industry's doing, not something this app can change. A
  phone number you *buy* directly from Twilio (rather than verify) behaves better.
- **Trial accounts** can only call numbers you've verified, and play a short "trial
  account" message first. Upgrading your Twilio account removes both limits.
- **Costs.** Twilio charges a small per-minute rate for calls (around a penny a minute
  for U.S. calls). Check current rates on Twilio's pricing page.
- **This is for your own use only.** There's no password protection, so only run it on
  your own computer. Don't put it on a public website.

---

## Under the hood (optional — for the curious or technical)

This is a single-user, local-only dialer built with Next.js and the Twilio Voice
JavaScript SDK. No database, no login, one folder.

**How a call flows:** the browser gets a short-lived access token from `/api/token`,
registers a Twilio `Device`, and on **Call** sends `{ To, callerId }` to Twilio.
Twilio then asks your `/api/voice` route (reachable through the ngrok tunnel) what to
do, and that route returns TwiML that dials the number with your chosen caller ID:

```xml
<Response>
  <Dial callerId="+15551234567" answerOnBridge="true">
    <Number>+15559876543</Number>
  </Dial>
</Response>
```

**Project layout:**

```
app/
  page.tsx                # The dialer page
  api/
    token/route.ts        # Issues a short-lived Voice access token
    voice/route.ts        # Returns the TwiML that places the call
components/
  Dialer.tsx              # The on-screen dialer (dropdown, keypad, call button)
lib/
  callerIds.ts            # Parses your caller ID list
  twilio.ts               # Loads settings from .env.local
scripts/
  sync-tunnel.mjs         # Auto-updates the Twilio "Voice URL" to the current ngrok address
```

**The auto-sync script** (`scripts/sync-tunnel.mjs`) runs automatically before
`npm run dev`. It reads the current tunnel address from ngrok's local API and updates
your TwiML App's Voice URL so you never have to edit it by hand. You can also run it
on its own with `npm run sync-tunnel` if you restart ngrok while the app is already
running.

**Notes for developers:**

- Secrets live only in `.env.local` and are read server-side; they never reach the
  browser. Caller IDs are validated server-side on every call.
- Phone numbers use E.164 format (`+15551234567`) everywhere.
- Access tokens last one hour and auto-refresh via the SDK's `tokenWillExpire` event.
- `/api/voice` has no Twilio signature validation — a deliberate simplification for
  local-only use. If you ever expose it beyond localhost plus a private tunnel, add
  `twilio.validateRequest`.
