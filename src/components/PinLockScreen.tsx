"use client";

import { useState } from "react";
import { Delete, Lock } from "lucide-react";
import { hashPin } from "@/lib/storage/indexedDb";
import { YawmaticBrandMark } from "@/components/YawmaticBrandMark";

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
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0F0F10] px-6 text-[#F2F2F2]">
      <div className="mb-8 flex flex-col items-center text-center">
        <YawmaticBrandMark />
        <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#FF5A1F]/30 bg-[#FF5A1F]/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FF5A1F]">
          <Lock className="h-3 w-3" />
          YAWMATIC Keep Locked
        </div>
        <h1 className="font-display mt-3 text-xl font-extrabold tracking-tight">
          Enter 4-Digit PIN
        </h1>
        <p className="mt-1 text-xs text-[#BFC2C7]">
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
                    ? "scale-110 bg-[#FF5A1F] ring-4 ring-[#FF5A1F]/25"
                    : "border-2 border-white/20 bg-transparent"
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
      <div className="grid w-full max-w-[260px] grid-cols-3 gap-3.5">
        {keypad.map((key, idx) => {
          if (key === "") return <div key={idx} />;
          if (key === "back") {
            return (
              <button
                key={idx}
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                className="flex h-16 items-center justify-center rounded-xl border border-white/10 bg-[#161618] text-[#BFC2C7] transition active:scale-95 hover:border-[#FF5A1F]/40"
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
              className="font-display flex h-16 items-center justify-center rounded-xl border border-white/10 bg-[#161618] text-xl font-extrabold text-[#F2F2F2] transition active:scale-95 hover:border-[#FF5A1F]/40"
            >
              {key}
            </button>
          );
        })}
      </div>
    </div>
  );
}
