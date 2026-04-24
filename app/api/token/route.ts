import { NextResponse } from "next/server";
import twilio from "twilio";
import { getTwilioConfig, LOCAL_IDENTITY } from "@/lib/twilio";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { accountSid, apiKey, apiSecret, twimlAppSid } = getTwilioConfig();

    const AccessToken = twilio.jwt.AccessToken;
    const VoiceGrant = AccessToken.VoiceGrant;

    const token = new AccessToken(accountSid, apiKey, apiSecret, {
      identity: LOCAL_IDENTITY,
      ttl: 3600,
    });

    token.addGrant(
      new VoiceGrant({
        outgoingApplicationSid: twimlAppSid,
        incomingAllow: false,
      }),
    );

    return NextResponse.json({
      token: token.toJwt(),
      identity: LOCAL_IDENTITY,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "token error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
