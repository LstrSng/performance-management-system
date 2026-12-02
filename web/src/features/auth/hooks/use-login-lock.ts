"use client";

import { useCallback, useEffect, useState } from "react";

const ENDED = "You can try to log in again.";

/** The countdown of a paused login. It counts to a moment, so a slow timer does not stretch it. */
export function useLoginLock() {
  const [lock, setLock] = useState({ endsAt: 0, secondsLeft: 0, notice: "" });
  const { endsAt } = lock;

  useEffect(() => {
    if (!endsAt) return;
    const timer = setInterval(() => {
      const secondsLeft = Math.ceil((endsAt - Date.now()) / 1000);
      setLock((current) =>
        secondsLeft > 0 ? { ...current, secondsLeft } : { endsAt: 0, secondsLeft: 0, notice: ENDED },
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  const start = useCallback((seconds: number, notice: string) => {
    setLock({ endsAt: Date.now() + seconds * 1000, secondsLeft: seconds, notice });
  }, []);
  const release = useCallback(() => setLock({ endsAt: 0, secondsLeft: 0, notice: "" }), []);

  return { secondsLeft: lock.secondsLeft, notice: lock.notice, start, release };
}
