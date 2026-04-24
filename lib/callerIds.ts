export type CallerId = {
  label: string;
  number: string;
};

// Read caller IDs from TWILIO_CALLER_IDS in .env.local.
// Format: "Label=+15551234567,Label=+15551234568"
// Example: TWILIO_CALLER_IDS=Me=+15551234567,Wife=+15551234568,Mom=+15551234569,Office=+15551234570
export function getCallerIds(): CallerId[] {
  const raw = process.env.TWILIO_CALLER_IDS;
  if (!raw) {
    throw new Error(
      "Missing environment variable: TWILIO_CALLER_IDS (format: Label=+1555...,Label=+1555...)",
    );
  }

  const entries = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((pair) => {
      const eq = pair.indexOf("=");
      if (eq === -1) {
        throw new Error(
          `Invalid TWILIO_CALLER_IDS entry "${pair}" — expected "Label=+1555..."`,
        );
      }
      const label = pair.slice(0, eq).trim();
      const number = pair.slice(eq + 1).trim();
      if (!label || !number) {
        throw new Error(
          `Invalid TWILIO_CALLER_IDS entry "${pair}" — label and number required`,
        );
      }
      if (!number.startsWith("+")) {
        throw new Error(
          `Caller ID "${number}" must be E.164 format (start with +)`,
        );
      }
      return { label, number };
    });

  if (entries.length === 0) {
    throw new Error("TWILIO_CALLER_IDS is empty");
  }

  return entries;
}

export function isAllowedCallerId(number: string): boolean {
  return getCallerIds().some((c) => c.number === number);
}
