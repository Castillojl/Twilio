const REQUIRED = [
  "TWILIO_ACCOUNT_SID",
  "TWILIO_API_KEY",
  "TWILIO_API_SECRET",
  "TWILIO_TWIML_APP_SID",
] as const;

export function getTwilioConfig() {
  for (const key of REQUIRED) {
    if (!process.env[key]) {
      throw new Error(`Missing environment variable: ${key}`);
    }
  }
  return {
    accountSid: process.env.TWILIO_ACCOUNT_SID!,
    apiKey: process.env.TWILIO_API_KEY!,
    apiSecret: process.env.TWILIO_API_SECRET!,
    twimlAppSid: process.env.TWILIO_TWIML_APP_SID!,
  };
}

export const LOCAL_IDENTITY = "local-user";
