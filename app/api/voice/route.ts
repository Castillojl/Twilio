import { NextRequest, NextResponse } from "next/server";
import twilio from "twilio";
import { isAllowedCallerId } from "@/lib/callerIds";

const VoiceResponse = twilio.twiml.VoiceResponse;

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const to = String(form.get("To") ?? "").trim();
  const callerId = String(form.get("callerId") ?? "").trim();

  const twiml = new VoiceResponse();

  if (!to || !callerId) {
    twiml.say("Missing destination number or caller ID.");
    return xml(twiml.toString(), 400);
  }

  if (!isAllowedCallerId(callerId)) {
    twiml.say("The selected caller ID is not allowed.");
    return xml(twiml.toString(), 403);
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
