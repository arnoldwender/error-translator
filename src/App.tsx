import { useState, useCallback, useEffect, useRef, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from './hooks/useTranslation';
import { useAchievements } from './hooks/useAchievements';
import { useSoundEffects } from './hooks/useSoundEffects';
import { shouldReduceMotion } from './utils/motionGuards';
import { ScanlineOverlay } from './components/ScanlineOverlay';
import { Header } from './components/Header';
import { PersonaSelector } from './components/PersonaSelector';
import { ErrorInput } from './components/ErrorInput';
import { TranslationLogs } from './components/TranslationLogs';
import { ResultCard } from './components/ResultCard';
import { IdleState } from './components/IdleState';
import { CliMode } from './components/CliMode';
import { AchievementBadges } from './components/AchievementBadges';
import { AchievementToast } from './components/AchievementToast';
import { Footer } from './components/Footer';

const SentryDashboard = lazy(() =>
  import('./components/SentryDashboard').then((m) => ({ default: m.SentryDashboard }))
);
const JiraTicket = lazy(() =>
  import('./components/JiraTicket').then((m) => ({ default: m.JiraTicket }))
);
const EmotionalTimeline = lazy(() =>
  import('./components/EmotionalTimeline').then((m) => ({ default: m.EmotionalTimeline }))
);
const ChangelogProTier = lazy(() =>
  import('./components/ChangelogProTier').then((m) => ({ default: m.ChangelogProTier }))
);
const HallOfFame = lazy(() =>
  import('./components/HallOfFame').then((m) => ({ default: m.HallOfFame }))
);

/* ------------------------------------------------------------------ */
/* Main app — orchestrates translation, sound, confetti, achievements  */
/* Now includes Sentry dashboard, Jira tickets, emotional timeline,   */
/* CLI mode, changelog, and pro tier                                   */
/* ------------------------------------------------------------------ */

export default function App() {
  const [input, setInput] = useState('');
  const [cliMode, setCliMode] = useState(false);
  const confettiTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { phase, result, logs, count, persona, setPersona, translate, reset } = useTranslation();
  const { achievements, unlocked, newAchievement, dismissAchievement, checkAchievements, unlock } = useAchievements();
  const { play, toggle } = useSoundEffects();

  /* Fire confetti on drama queen translations */
  useEffect(() => {
    const clearTimers = () => {
      confettiTimersRef.current.forEach((timer) => clearTimeout(timer));
      confettiTimersRef.current = [];
    };

    if (phase === 'done' && result) {
      /* Play the error-specific sound effect */
      play(result.sound);

      if (!shouldReduceMotion()) {
        const fireBurst = async (opts: {
          particleCount: number;
          spread: number;
          origin: { y: number };
          colors: string[];
        }) => {
          const { default: confetti } = await import('canvas-confetti');
          confetti(opts);
        };

        /* Drama queen mode gets confetti on severity >= 2 */
        if (persona === 'drama' && result.severity >= 2) {
          confettiTimersRef.current.push(
            setTimeout(() => {
              void fireBurst({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#ff2e82', '#ff5c9d', '#ff80b3', '#cc0055'],
              });
            }, 300)
          );
        }

        /* High severity always gets a smaller confetti burst */
        if (result.severity >= 4) {
          confettiTimersRef.current.push(
            setTimeout(() => {
              void fireBurst({
                particleCount: 50,
                spread: 100,
                origin: { y: 0.5 },
                colors: ['#ff2e82', '#ff4444', '#ff6644'],
              });
            }, 500)
          );
        }
      }

      /* Track achievement */
      checkAchievements(persona);

      /* Easter egg achievement for empty input */
      if (result.code === '(empty input)') {
        unlock('easter');
      }
    }

    return clearTimers;
  }, [phase, result, persona, play, checkAchievements, unlock]);

  const handleTranslate = useCallback(() => {
    /* Easter egg: allow empty input (it has a special result) */
    translate(input);
  }, [input, translate]);

  const handleReset = useCallback(() => {
    reset();
    setInput('');
  }, [reset]);

  const handleShare = useCallback(() => {
    unlock('sharer');
  }, [unlock]);

  const handleCliToggle = useCallback(() => {
    setCliMode((prev) => !prev);
  }, []);

  return (
    <div className="min-h-screen bg-black text-[--neon] font-[inherit] overflow-hidden relative">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <ScanlineOverlay />

      {/* Achievement toast */}
      <AchievementToast achievement={newAchievement} onDismiss={dismissAchievement} />

      <div className="max-w-[700px] mx-auto px-6 py-8 relative z-10">
        <Header translationCount={count} onSoundToggle={toggle} />

        <main id="main-content" tabIndex={-1}>
          {/* CLI Mode toggle + terminal */}
          <CliMode
            isActive={cliMode}
            onToggle={handleCliToggle}
            persona={persona}
            onPersonaChange={setPersona}
          />

          {/* Standard GUI mode — hidden when CLI is active */}
          {!cliMode && (
            <>
              {/* Persona selector */}
              <PersonaSelector persona={persona} onChange={setPersona} />

              <ErrorInput
                input={input}
                onInputChange={setInput}
                phase={phase}
                onTranslate={handleTranslate}
              />

              <TranslationLogs logs={logs} phase={phase} />

              {/* Results — no AnimatePresence to prevent black screen on phase transitions */}
              {result && phase === 'done' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {/* Sentry-style issue dashboard */}
                  <Suspense fallback={null}>
                    <SentryDashboard
                      key={`sentry-${result.code}-${persona}`}
                      result={result}
                      persona={persona}
                    />
                  </Suspense>

                  {/* Original translation result card */}
                  <ResultCard
                    key={result.code + persona}
                    result={result}
                    persona={persona}
                    onReset={handleReset}
                    onRetranslate={handleTranslate}
                    onShare={handleShare}
                  />

                  {/* Jira ticket generator */}
                  <Suspense fallback={null}>
                    <JiraTicket
                      key={`jira-${result.code}-${persona}`}
                      result={result}
                      persona={persona}
                    />
                  </Suspense>

                  {/* Developer emotional state timeline */}
                  <Suspense fallback={null}>
                    <EmotionalTimeline
                      key={`timeline-${result.code}-${persona}`}
                      result={result}
                      translationCount={count}
                    />
                  </Suspense>
                </motion.div>
              )}

              {phase === 'idle' && <IdleState />}

              {/* Changelog + Pro Tier */}
              <Suspense fallback={null}>
                <ChangelogProTier />
              </Suspense>

              {/* Hall of Fame */}
              <Suspense fallback={null}>
                <HallOfFame />
              </Suspense>

              {/* Achievements */}
              <AchievementBadges achievements={achievements} unlocked={unlocked} />
            </>
          )}
        </main>

        <Footer />
      </div>
    </div>
  );
}
