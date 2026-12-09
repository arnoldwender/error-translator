import { useState, useEffect } from 'react';
import { glitchText } from '../utils/glitch';
import { shouldReduceMotion } from '../utils/motionGuards';

const BASE_TITLE = 'ERROR TRANSLATOR';

export function useGlitchTitle() {
  const [title, setTitle] = useState(BASE_TITLE);

  useEffect(() => {
    if (shouldReduceMotion()) return;
    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    const iv = setInterval(() => {
      setTitle(glitchText(BASE_TITLE, 0.12));
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => setTitle(BASE_TITLE), 120);
    }, 3500);
    return () => {
      clearInterval(iv);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, []);

  return title;
}
