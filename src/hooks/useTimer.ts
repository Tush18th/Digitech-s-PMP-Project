import { useState, useEffect } from 'react';

export function useTimer(startTime: number | null | undefined, isRunning: boolean, baseSeconds: number = 0): number {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isRunning || !startTime) {
      setElapsed(0);
      return;
    }

    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, startTime]);

  return baseSeconds + (isRunning ? elapsed : 0);
}
