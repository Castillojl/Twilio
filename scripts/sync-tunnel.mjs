// Auto-sync the Twilio TwiML App's Voice URL to the current ngrok tunnel.
//
// Browser-based outbound calling needs Twilio to reach /api/voice over the
// public internet. ngrok's free tier rotates the tunnel URL on every restart,
// so the TwiML App's Voice URL goes stale and calls fail with the spoken
// message "An application error has occurred."
//
// This script reads the live tunnel from ngrok's local API, then updates the
// TwiML App's Voice URL if it differs. It runs automatically before `npm run
// dev` (see the "predev" script) and can also be run on its own:
//
//   npm run sync-tunnel
//
// If ngrok isn't up yet, it polls for a short window and then gives up without
// blocking `next dev` from starting.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import twilio from "twilio";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const NGROK_API = "http://127.0.0.1:4040/api/tunnels";
const LOCAL_PORT = "3000";
const VOICE_PATH = "/api/voice";
const POLL_TIMEOUT_MS = 20_000;
const POLL_INTERVAL_MS = 1_000;

function loadEnvLocal() {
  let text;
  try {
    text = readFileSync(join(ROOT, ".env.local"), "utf8");
  } catch {
    return;
  }
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getTunnelUrl() {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  let warnedWaiting = false;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(NGROK_API);
      const data = await res.json();
      const tunnels = data.tunnels ?? [];
      // Prefer the https tunnel that forwards to our local dev port.
      const match =
        tunnels.find(
          (t) =>
            t.proto === "https" &&
            String(t.config?.addr ?? "").includes(`:${LOCAL_PORT}`),
        ) ?? tunnels.find((t) => t.proto === "https");
      if (match) return match.public_url;
    } catch {
      // ngrok API not up yet — keep polling.
    }
    if (!warnedWaiting) {
      console.log("[sync-tunnel] waiting for ngrok tunnel…");
      warnedWaiting = true;
    }
    await sleep(POLL_INTERVAL_MS);
  }
  return null;
}

async function main() {
  loadEnvLocal();

  const {
    TWILIO_ACCOUNT_SID,
    TWILIO_API_KEY,
    TWILIO_API_SECRET,
    TWILIO_AUTH_TOKEN,
    TWILIO_TWIML_APP_SID,
  } = process.env;

  if (!TWILIO_ACCOUNT_SID || !TWILIO_TWIML_APP_SID) {
    console.warn(
      "[sync-tunnel] TWILIO_ACCOUNT_SID or TWILIO_TWIML_APP_SID missing — skipping.",
    );
    return;
  }

  const tunnelUrl = await getTunnelUrl();
  if (!tunnelUrl) {
    console.warn(
      "[sync-tunnel] no ngrok tunnel found — start `ngrok http 3000`, then re-run `npm run sync-tunnel`. Continuing without sync.",
    );
    return;
  }

  const desiredVoiceUrl = tunnelUrl.replace(/\/$/, "") + VOICE_PATH;

  // API Key/Secret is preferred; fall back to Account SID + Auth Token.
  const client =
    TWILIO_API_KEY && TWILIO_API_SECRET
      ? twilio(TWILIO_API_KEY, TWILIO_API_SECRET, {
          accountSid: TWILIO_ACCOUNT_SID,
        })
      : twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

  const app = client.applications(TWILIO_TWIML_APP_SID);
  const current = await app.fetch();

  if (current.voiceUrl === desiredVoiceUrl && current.voiceMethod === "POST") {
    console.log(`[sync-tunnel] already current: ${desiredVoiceUrl}`);
    return;
  }

  await app.update({ voiceUrl: desiredVoiceUrl, voiceMethod: "POST" });
  console.log(
    `[sync-tunnel] updated Voice URL\n  from: ${current.voiceUrl || "(none)"}\n    to: ${desiredVoiceUrl}`,
  );
}

main().catch((err) => {
  // Never block `next dev` from starting; just report and move on.
  console.warn(`[sync-tunnel] skipped: ${err?.message ?? err}`);
});
