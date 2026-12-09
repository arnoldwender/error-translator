import { useState, useCallback, useRef, useEffect } from 'react';
import { ERROR_DATABASE, EASTER_EGGS, TRANSLATE_LOGS } from '../data/errors';
import type { ErrorEntry, Persona } from '../data/errors';
import { loadGlobalCount, saveGlobalCount } from '../utils/storage';

export type Phase = 'idle' | 'translating' | 'done';

export function useTranslation() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<ErrorEntry | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [count, setCount] = useState(loadGlobalCount);
  const [persona, setPersona] = useState<Persona>('therapist');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const translate = useCallback((input: string) => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    /* Easter egg: empty input */
    const trimmed = input.trim();
    const isEmptyEaster = trimmed === '';

    setPhase('translating');
    setLogs([]);
    setResult(null);

    const logMessages = TRANSLATE_LOGS[persona];
    let i = 0;

    intervalRef.current = setInterval(() => {
      if (i < logMessages.length) {
        setLogs((prev) => [...prev, logMessages[i]]);
        i++;
      } else {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }

        let match: ErrorEntry;

        if (isEmptyEaster) {
          match = EASTER_EGGS[''];
        } else {
          /* Try to find a matching error in the database */
          const found = ERROR_DATABASE.find((e) =>
            trimmed.toLowerCase().includes(e.code.toLowerCase())
          );
          match = found || ERROR_DATABASE[Math.floor(Math.random() * ERROR_DATABASE.length)];
        }

        setResult(match);
        const newCount = loadGlobalCount() + 1;
        saveGlobalCount(newCount);
        setCount(newCount);
        setPhase('done');
      }
    }, 300);
  }, [persona]);

  const reset = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setPhase('idle');
    setResult(null);
    setLogs([]);
  }, []);

  return { phase, result, logs, count, persona, setPersona, translate, reset };
}
