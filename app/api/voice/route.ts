import { NextRequest, NextResponse } from "next/server";
import twilio from "twilio";
import { isAllowedCallerId } from "@/lib/callerIds";

const VoiceResponse = twilio.twiml.VoiceResponse;

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const to = String(form.get("To") ?? "").trim();
  const callerId = String(form.get("callerId") ?? "").trim();
  const from = String(form.get("From") ?? "").trim();

  // Log every inbound webhook so failures are diagnosable from the dev terminal.
  console.log(
    `[voice] From=${from || "(none)"} To=${to || "(empty)"} callerId=${callerId || "(none)"}`,
  );

  const twiml = new VoiceResponse();

  // Return spoken TwiML with HTTP 200 rather than a 4xx. A non-2xx makes
  // Twilio's gateway HANGUP the call, which the browser SDK surfaces as the
  // cryptic ConnectionError 31005 instead of an audible reason. A common
  // trigger is a stale/anonymous Device connecting with no params.
  if (!to || !callerId) {
    console.warn(
      `[voice] rejected: missing To or callerId (From=${from || "(none)"}). ` +
        "Likely a stale browser tab or non-dialer client — reload http://localhost:3000.",
    );
    twiml.say(
      "This call was placed without a destination number or caller I D. " +
        "Please reload the dialer and try again.",
    );
    twiml.hangup();
    return xml(twiml.toString());
  }

  if (!isAllowedCallerId(callerId)) {
    console.warn(`[voice] rejected: caller ID ${callerId} not in allowlist.`);
    twiml.say("The selected caller I D is not allowed.");
    twiml.hangup();
    return xml(twiml.toString());
  }

  twiml
    .dial({ callerId, answerOnBridge: true })
    .number(to);

  return xml(twiml.toString());
}

function xml(body: string, status = 200) {
  return new NextResponse(body, {
    status,
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}
