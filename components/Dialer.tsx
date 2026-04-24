"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Call, Device as DeviceType } from "@twilio/voice-sdk";
import type { CallerId } from "@/lib/callerIds";

type Status =
  | "idle"
  | "initializing"
  | "ready"
  | "connecting"
  | "ringing"
  | "connected"
  | "ended"
  | "failed";

const LS_CALLER = "dialer.lastCallerId";
const LS_RECENT = "dialer.recentNumbers";
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

export default function Dialer({ callerIds }: { callerIds: CallerId[] }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [destination, setDestination] = useState("");
  const [selected, setSelected] = useState<string>(callerIds[0]?.number ?? "");
  const [recent, setRecent] = useState<string[]>([]);
  const deviceRef = useRef<DeviceType | null>(null);
  const callRef = useRef<Call | null>(null);

  useEffect(() => {
    const savedCaller = localStorage.getItem(LS_CALLER);
    if (savedCaller && callerIds.some((c) => c.number === savedCaller)) {
      setSelected(savedCaller);
    }
    const savedRecent = localStorage.getItem(LS_RECENT);
    if (savedRecent) {
      try {
        const parsed = JSON.parse(savedRecent);
        if (Array.isArray(parsed)) setRecent(parsed.filter((x) => typeof x === "string"));
      } catch {
        // ignore
      }
    }
  }, [callerIds]);

  useEffect(() => {
    if (selected) localStorage.setItem(LS_CALLER, selected);
  }, [selected]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setStatus("initializing");
      setError(null);
      try {
        const res = await fetch("/api/token", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to fetch token");
        if (cancelled) return;

        const { Device } = await import("@twilio/voice-sdk");
        const device = new Device(data.token, {
          logLevel: 1,
          codecPreferences: ["opus" as never, "pcmu" as never],
        });

        device.on("registered", () => setStatus("ready"));
        device.on("error", (e: Error) => {
          setError(e.message);
          setStatus("failed");
        });
        device.on("tokenWillExpire", async () => {
          try {
            const r = await fetch("/api/token", { cache: "no-store" });
            const d = await r.json();
            if (d.token) device.updateToken(d.token);
          } catch {
            // ignore; device will surface errors on next action
          }
        });

        await device.register();
        deviceRef.current = device;
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          setStatus("failed");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      try {
        deviceRef.current?.destroy();
      } catch {
        // ignore
      }
      deviceRef.current = null;
    };
  }, []);

  const saveRecent = useCallback((num: string) => {
    setRecent((prev) => {
      const next = [num, ...prev.filter((n) => n !== num)].slice(0, 8);
      localStorage.setItem(LS_RECENT, JSON.stringify(next));
      return next;
    });
  }, []);

  async function placeCall() {
    setError(null);
    const device = deviceRef.current;
    if (!device) {
      setError("Device not ready");
      return;
    }
    const to = destination.trim();
    if (!to) {
      setError("Enter a destination number");
      return;
    }
    if (!selected) {
      setError("Select a caller ID");
      return;
    }

    try {
      setStatus("connecting");
      const call = await device.connect({
        params: { To: to, callerId: selected },
      });
      callRef.current = call;

      call.on("ringing", () => setStatus("ringing"));
      call.on("accept", () => setStatus("connected"));
      call.on("disconnect", () => {
        setStatus("ended");
        callRef.current = null;
      });
      call.on("cancel", () => {
        setStatus("ended");
        callRef.current = null;
      });
      call.on("reject", () => {
        setStatus("ended");
        callRef.current = null;
      });
      call.on("error", (e: Error) => {
        setError(e.message);
        setStatus("failed");
      });

      saveRecent(to);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus("failed");
    }
  }

  function hangUp() {
    try {
      callRef.current?.disconnect();
    } catch {
      // ignore
    }
    callRef.current = null;
  }

  function onKeyPress(d: string) {
    if (callRef.current && status === "connected") {
      try {
        callRef.current.sendDigits(d);
      } catch {
        // ignore
      }
    } else {
      setDestination((prev) => prev + d);
    }
  }

  const inCall =
    status === "connecting" || status === "ringing" || status === "connected";
  const selectedEntry = callerIds.find((c) => c.number === selected);
  const selectedLabel = selectedEntry?.label ?? "—";

  return (
    <main className="dialer">
      <div className="card">
        <header className="header">
          <h1>Dialer</h1>
          <div className={`pill pill-${status}`}>{status}</div>
        </header>

        <div className="current-caller">
          <span className="muted">Calling as</span>
          <strong>{selectedLabel}</strong>
          <span className="muted">{selected || "—"}</span>
        </div>

        <label className="field">
          <span>Caller ID</span>
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            disabled={inCall}
          >
            {callerIds.map((c) => (
              <option key={c.number} value={c.number}>
                {c.label} — {c.number}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Destination</span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="+15555550123"
            disabled={inCall}
          />
        </label>

        <div className="keypad">
          {KEYS.map((d) => (
            <button
              key={d}
              type="button"
              className="key"
              onClick={() => onKeyPress(d)}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="actions">
          <button
            type="button"
            className="btn call"
            onClick={placeCall}
            disabled={inCall || status === "initializing"}
          >
            Call
          </button>
          <button
            type="button"
            className="btn hang"
            onClick={hangUp}
            disabled={!inCall}
          >
            Hang Up
          </button>
        </div>

        {error && <div className="error">{error}</div>}

        {recent.length > 0 && (
          <div className="recent">
            <div className="recent-label">Recent</div>
            <ul>
              {recent.map((n) => (
                <li key={n}>
                  <button
                    type="button"
                    onClick={() => setDestination(n)}
                    disabled={inCall}
                  >
                    {n}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}
