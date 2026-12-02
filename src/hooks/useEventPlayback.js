import { useState, useEffect, useCallback } from "react";

// Shows events one by one with a delay.
// Returns how many events are visible now, and a function to show all of them at once.
export default function useEventPlayback(total, interval = 1200, instant = false) {
  const [count, setCount] = useState(instant ? total : Math.min(1, total));

  useEffect(() => {
    if (count >= total) return;
    const timer = setTimeout(() => setCount((c) => c + 1), interval);
    return () => clearTimeout(timer);
  }, [count, total, interval]);

  const skip = useCallback(() => setCount(total), [total]);

  return { count, done: count >= total, skip };
}
