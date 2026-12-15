import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MotionPreset } from '../../types/crm';

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_TIMING = {
  buttonTapMs: 120,
  cardHoverMs: 180,
  dropdownMs: 210,
  pageMs: 260,
  drawerMs: 320,
  workspaceCrossfadeMs: 380,
  dashboardStaggerMs: 60,
} as const;

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function resolveEffectiveMotionTier(
  preset: MotionPreset | undefined,
  osReduced: boolean
): MotionPreset {
  if (osReduced || preset === 'reduced') return 'reduced';
  if (preset === 'minimal') return 'minimal';
  return 'premium';
}

interface MotionCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverLift?: boolean;
  index?: number;
  tier?: MotionPreset;
  ariaLabel?: string;
}

export function MotionCard({
  children,
  className = '',
  onClick,
  hoverLift = true,
  index = 0,
  tier = 'premium',
  ariaLabel,
}: MotionCardProps) {
  const isReduced = tier === 'reduced';
  const isMinimal = tier === 'minimal';

  return (
    <motion.div
      aria-label={ariaLabel}
      onClick={onClick}
      initial={isReduced ? false : { opacity: 0, y: isMinimal ? 4 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        isReduced
          ? { duration: 0 }
          : {
              duration: isMinimal ? 0.16 : 0.28,
              delay: isMinimal ? 0 : Math.min(index * 0.045, 0.36),
              ease: MOTION_EASE,
            }
      }
      whileHover={
        !isReduced && hoverLift && tier === 'premium'
          ? { y: -3, transition: { duration: 0.18, ease: MOTION_EASE } }
          : undefined
      }
      whileTap={onClick && !isReduced ? { scale: 0.99 } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MotionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  tier?: MotionPreset;
}

export function MotionButton({
  children,
  className = '',
  tier = 'premium',
  disabled,
  ...rest
}: MotionButtonProps) {
  const isReduced = tier === 'reduced';

  return (
    <motion.button
      {...(rest as Record<string, unknown>)}
      disabled={disabled}
      whileTap={!disabled && !isReduced ? { scale: 0.975 } : undefined}
      transition={{ duration: 0.12, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.button>
  );
}

interface MotionStaggerGridProps {
  children: React.ReactNode;
  className?: string;
  tier?: MotionPreset;
}

export function MotionStaggerGrid({
  children,
  className = '',
  tier = 'premium',
}: MotionStaggerGridProps) {
  const isReduced = tier === 'reduced';
  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        isReduced
          ? { duration: 0 }
          : { duration: tier === 'minimal' ? 0.18 : 0.32, ease: MOTION_EASE }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MotionDropdownProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
  tier?: MotionPreset;
}

export function MotionDropdown({
  open,
  children,
  className = '',
  tier = 'premium',
}: MotionDropdownProps) {
  const isReduced = tier === 'reduced';
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={isReduced ? { opacity: 1 } : { opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={isReduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
          transition={
            isReduced
              ? { duration: 0 }
              : { duration: 0.2, ease: MOTION_EASE }
          }
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
