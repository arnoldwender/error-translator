import { useState, useCallback, useEffect, useRef } from 'react';
import type { Persona } from '../data/errors';
import {
  loadAchievementsState,
  saveAchievementsState,
  type AchievementsState,
} from '../utils/storage';

/* ------------------------------------------------------------------ */
/* Achievement system — tracks milestones and shows toast notifs       */
/* ------------------------------------------------------------------ */

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
}

const ALL_ACHIEVEMENTS: Achievement[] = [
  { id: 'first', title: 'First Translation', description: 'Translated your first error', icon: '🎉' },
  { id: 'polyglot', title: 'Polyglot', description: 'Used all 5 translation personas', icon: '🌍' },
  { id: 'connoisseur', title: 'Error Connoisseur', description: 'Translated 20 errors', icon: '🍷' },
  { id: 'speedrun', title: 'Speed Debugger', description: 'Translated 5 errors in one session', icon: '⚡' },
  { id: 'easter', title: 'Easter Egg Hunter', description: 'Found a hidden easter egg', icon: '🥚' },
  { id: 'drama_fan', title: 'Drama Enthusiast', description: 'Used Drama Queen mode 5 times', icon: '👑' },
  { id: 'sharer', title: 'Misery Loves Company', description: 'Copied a translation to share', icon: '📤' },
];

export function useAchievements() {
  const [state, setState] = useState<AchievementsState>(loadAchievementsState);
  const hasInteractedRef = useRef(false);
  const checkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [newAchievement, setNewAchievement] = useState<Achievement | null>(null);

  /* Save to localStorage only after the user changed something: writing the untouched
     initial state on page load is storage without user action (§ 25 Abs. 1 TDDDG) */
  useEffect(() => {
    if (!hasInteractedRef.current) return;
    saveAchievementsState(state);
  }, [state]);

  /* Auto-dismiss toast after 4 seconds */
  useEffect(() => {
    if (newAchievement) {
      const t = setTimeout(() => setNewAchievement(null), 4000);
      return () => clearTimeout(t);
    }
  }, [newAchievement]);

  useEffect(() => {
    return () => {
      if (checkTimerRef.current) clearTimeout(checkTimerRef.current);
    };
  }, []);

  const unlock = useCallback((id: string) => {
    const achievement = ALL_ACHIEVEMENTS.find((a) => a.id === id);
    if (!achievement) return;
    hasInteractedRef.current = true;
    setState((prev) => {
      if (prev.unlocked.includes(id)) return prev;
      setNewAchievement(achievement);
      return { ...prev, unlocked: [...prev.unlocked, id] };
    });
  }, []);

  const recordTranslation = useCallback((persona: Persona) => {
    hasInteractedRef.current = true;
    setState((prev) => {
      const newTotal = prev.totalCount + 1;
      const newSession = prev.sessionCount + 1;
      const newDrama = persona === 'drama' ? prev.dramaCount + 1 : prev.dramaCount;
      const newPersonas = prev.personas.includes(persona) ? prev.personas : [...prev.personas, persona];
      return { ...prev, totalCount: newTotal, sessionCount: newSession, dramaCount: newDrama, personas: newPersonas };
    });
  }, []);

  /* Check and trigger achievements based on current state */
  const checkAchievements = useCallback((persona: Persona) => {
    recordTranslation(persona);

    if (checkTimerRef.current) clearTimeout(checkTimerRef.current);
    /* Use timeout so state is updated before checking */
    checkTimerRef.current = setTimeout(() => {
      setState((prev) => {
        const toUnlock: string[] = [];

        if (prev.totalCount >= 1 && !prev.unlocked.includes('first')) toUnlock.push('first');
        if (prev.personas.length >= 5 && !prev.unlocked.includes('polyglot')) toUnlock.push('polyglot');
        if (prev.totalCount >= 20 && !prev.unlocked.includes('connoisseur')) toUnlock.push('connoisseur');
        if (prev.sessionCount >= 5 && !prev.unlocked.includes('speedrun')) toUnlock.push('speedrun');
        if (prev.dramaCount >= 5 && !prev.unlocked.includes('drama_fan')) toUnlock.push('drama_fan');

        if (toUnlock.length > 0) {
          hasInteractedRef.current = true;
          const first = ALL_ACHIEVEMENTS.find((a) => a.id === toUnlock[0]);
          if (first) setNewAchievement(first);
          return { ...prev, unlocked: [...prev.unlocked, ...toUnlock] };
        }
        return prev;
      });
    }, 100);
  }, [recordTranslation]);

  return {
    achievements: ALL_ACHIEVEMENTS,
    unlocked: state.unlocked,
    newAchievement,
    dismissAchievement: () => setNewAchievement(null),
    checkAchievements,
    unlock,
  };
}
