"use client";

import { useState } from "react";
import { Delete, Lock, ShieldCheck } from "lucide-react";
import { hashPin } from "@/lib/storage/indexedDb";

interface PinLockScreenProps {
  expectedHash: string;
  onUnlock: () => void;
}

export function PinLockScreen({ expectedHash, onUnlock }: PinLockScreenProps) {
  const [digits, setDigits] = useState("");
  const [error, setError] = useState(false);

  const handleDigit = async (digit: string) => {
    if (digits.length >= 4) return;
    const next = digits + digit;
    setDigits(next);
    setError(false);

    if (next.length === 4) {
      const candidateHash = await hashPin(next);
      if (candidateHash === expectedHash) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => {
          setDigits("");
          setError(false);
        }, 450);
      }
    }
  };

  const handleBackspace = () => {
    setDigits((prev) => prev.slice(0, -1));
    setError(false);
  };

  const keypad = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/98 px-6 text-white backdrop-blur-xl">
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-500/15 ring-1 ring-sky-400/40">
          <ShieldCheck className="h-8 w-8 text-sky-400" />
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
          <Lock className="h-3.5 w-3.5" />
          YAWMATIC Keep Locked
        </div>
        <h1 className="mt-2 text-xl font-bold tracking-tight">
          Enter 4-Digit Vault PIN
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Documents stay encrypted locally on this device.
        </p>
      </div>

      {/* PIN indicator dots */}
      <div className={`mb-8 flex gap-4 ${error ? "animate-shake" : ""}`}>
        {[0, 1, 2, 3].map((idx) => {
          const filled = idx < digits.length;
          return (
            <div
              key={idx}
              className={`h-4 w-4 rounded-full transition-all duration-150 ${
                error
                  ? "bg-rose-500 ring-4 ring-rose-500/25"
                  : filled
                    ? "scale-110 bg-sky-400 ring-4 ring-sky-400/25"
                    : "border-2 border-slate-600 bg-transparent"
              }`}
            />
          );
        })}
      </div>

      {error && (
        <p className="-mt-4 mb-4 text-xs font-medium text-rose-400">
          Incorrect PIN. Try again.
        </p>
      )}

      {/* Numeric keypad */}
      <div className="grid w-full max-w-[260px] grid-cols-3 gap-4">
        {keypad.map((key, idx) => {
          if (key === "") {
            return <div key={idx} />;
          }
          if (key === "back") {
            return (
              <button
                key={idx}
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                className="flex h-16 items-center justify-center rounded-2xl bg-slate-900/70 text-slate-300 transition active:scale-95 hover:bg-slate-800"
              >
                <Delete className="h-5 w-5" />
              </button>
            );
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleDigit(key)}
              className="flex h-16 items-center justify-center rounded-2xl bg-slate-900/90 text-xl font-semibold text-white ring-1 ring-slate-800 transition active:scale-95 hover:bg-slate-800"
            >
              {key}
            </button>
          );
        })}
      </div>
    </div>
  );
}
