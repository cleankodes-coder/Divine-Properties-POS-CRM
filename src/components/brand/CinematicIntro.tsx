import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BrandLogo } from './BrandLogo';
import heroVillaBg from '../../assets/images/luxury_dha_villa_twilight_1797347939781.jpg';

interface CinematicIntroProps {
  visible: boolean;
  onComplete: () => void;
}

const CINEMATIC_EASE = [0.22, 1, 0.36, 1] as const;

export function CinematicIntro({ visible, onComplete }: CinematicIntroProps) {
  // Exact 4-beat choreography:
  // Beat 1 (0.0s - 0.8s): Reveal luxury architectural photograph gradually from darkness
  // Beat 2 (0.8s - 2.0s): Slow camera settle (1.06 -> 1.00) + soft charcoal readability overlay
  // Beat 3 (2.0s - 3.0s): Reveal original Divine Properties logo with gold sweep + progressive letter-spacing headline
  // Beat 4 (3.0s - 4.0s): Reveal personalized greeting ("Welcome back, Abuzar.") & smooth transition into workspace
  const [beat, setBeat] = useState<1 | 2 | 3 | 4 | 5>(1);

  useEffect(() => {
    if (!visible) return;
    setBeat(1);
    const t1 = window.setTimeout(() => setBeat(2), 800);
    const t2 = window.setTimeout(() => setBeat(3), 2000);
    const t3 = window.setTimeout(() => setBeat(4), 3000);
    const t4 = window.setTimeout(() => setBeat(5), 3650);
    const t5 = window.setTimeout(() => {
      try {
        sessionStorage.setItem('dp_intro_seen', '1');
      } catch {
        // ignore
      }
      onComplete();
    }, 4000);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
    };
  }, [visible, onComplete]);

  const handleSkip = () => {
    try {
      sessionStorage.setItem('dp_intro_seen', '1');
    } catch {
      // ignore
    }
    onComplete();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: beat === 5 ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: CINEMATIC_EASE }}
          className="fixed inset-0 z-[100] bg-[#09090B] text-white flex flex-col items-center justify-center overflow-hidden select-none"
        >
          {/* Beat 1 & 2: Full-screen locally bundled architectural villa twilight photo */}
          <motion.div
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{
              opacity: beat >= 1 ? 1 : 0,
              scale: beat >= 2 ? 1.0 : 1.06,
            }}
            transition={{
              opacity: { duration: 0.8, ease: CINEMATIC_EASE },
              scale: { duration: 2.2, ease: CINEMATIC_EASE },
            }}
            className="absolute inset-0 pointer-events-none"
          >
            <img
              src={heroVillaBg}
              alt="Divine Properties Luxury Architecture"
              className="w-full h-full object-cover object-[58%_42%] md:object-center"
            />
          </motion.div>

          {/* Beat 2: Soft charcoal readability gradient overlay keeping twilight architecture visible */}
          <motion.div
            initial={{ opacity: 0.92 }}
            animate={{ opacity: beat >= 2 ? 1 : 0.65 }}
            transition={{ duration: 1.1, ease: CINEMATIC_EASE }}
            className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#09090B]/88 via-[#09090B]/48 to-[#09090B]/58"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(12,12,15,0.22) 0%, rgba(9,9,11,0.72) 100%)',
            }}
          />

          {/* Beat 3 & 4: Original Divine Properties Logo, Gold Sweep, Headline & Personalized Greeting */}
          <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-xl">
            <AnimatePresence>
              {beat >= 3 && (
                <motion.div
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.65, ease: CINEMATIC_EASE }}
                  className="flex flex-col items-center"
                >
                  <div className="relative overflow-hidden p-1 rounded-[20px] bg-gradient-to-br from-[#CAA733]/80 via-[#F2E7C2]/45 to-[#A88624]/70 shadow-2xl">
                    <BrandLogo size="lg" />
                    <motion.div
                      initial={{ x: '-140%' }}
                      animate={{ x: '220%' }}
                      transition={{ duration: 0.95, delay: 0.15, ease: CINEMATIC_EASE }}
                      className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#F2E7C2]/55 to-transparent"
                    />
                  </div>

                  <motion.h1
                    initial={{ opacity: 0, y: 12, letterSpacing: '0.08em' }}
                    animate={{ opacity: 1, y: 0, letterSpacing: '0.2em' }}
                    transition={{ duration: 0.75, delay: 0.12, ease: CINEMATIC_EASE }}
                    className="mt-6 font-display text-2xl sm:text-3xl font-bold text-[#F2E7C2] drop-shadow-sm"
                  >
                    DIVINE PROPERTIES
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.25, ease: CINEMATIC_EASE }}
                    className="mt-2 text-xs sm:text-sm tracking-[0.26em] uppercase text-[#CAA733]"
                  >
                    DHA Islamabad · Real Estate & Financial Suite
                  </motion.p>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {beat >= 4 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: CINEMATIC_EASE }}
                  className="mt-5"
                >
                  <p className="text-sm sm:text-base font-medium text-white/95 tracking-wide">
                    Welcome back, Abuzar.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Preserved Skip Intro Control */}
          <button
            type="button"
            onClick={handleSkip}
            className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8 z-20 px-4 py-2 text-xs font-medium text-[#F2E7C2]/85 hover:text-white bg-[#111111]/60 hover:bg-[#111111]/85 backdrop-blur-sm border border-[#CAA733]/40 hover:border-[#CAA733] rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Skip Intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
