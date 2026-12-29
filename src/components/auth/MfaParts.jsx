import { useEffect, useState } from "react";

export function MfaScreen({ children }) {
  return <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-6 py-12">{children}</main>;
}

export function useAppInfo() {
  return {};
}

export function useCooldown() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const timer = window.setTimeout(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  return [seconds, setSeconds];
}

export function CodeField({ id, value, onChange, onComplete }) {
  return (
    <input
      id={id}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      value={value}
      onChange={(event) => {
        const next = event.target.value.replace(/\D/g, "").slice(0, 6);
        onChange(next);
        if (next.length === 6) onComplete?.(next);
      }}
      className="w-full rounded-md border bg-background px-4 py-3 text-center text-lg tracking-[0.5em]"
      aria-label="Six-digit verification code"
    />
  );
}
