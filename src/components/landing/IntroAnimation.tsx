import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import prismLogoDark from '@/assets/prism-logo-dark.png';

interface IntroAnimationProps {
  onComplete: () => void;
}

export const IntroAnimation = ({ onComplete }: IntroAnimationProps) => {
  const [phase, setPhase] = useState<'lines' | 'logo' | 'text' | 'burst' | 'done'>('lines');

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase('logo'), 600),
      setTimeout(() => setPhase('text'), 1800),
      setTimeout(() => setPhase('burst'), 3200),
      setTimeout(() => setPhase('done'), 4000),
      setTimeout(() => onComplete(), 4200),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0A1118] overflow-hidden"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
        >
          {/* Scanning grid lines */}
          <motion.div
            className="absolute inset-0"
            style={{
              backgroundImage: `
                linear-gradient(rgba(249,115,22,0.04) 1px, transparent 1px),
                linear-gradient(90deg, rgba(249,115,22,0.04) 1px, transparent 1px)
              `,
              backgroundSize: '60px 60px',
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          />

          {/* Horizontal scan line */}
          <motion.div
            className="absolute left-0 right-0 h-[2px] z-10"
            style={{
              background: 'linear-gradient(90deg, transparent, #F97316, #FB923C, #F97316, transparent)',
              boxShadow: '0 0 20px rgba(249,115,22,0.6), 0 0 60px rgba(249,115,22,0.3)',
            }}
            initial={{ top: '-2px' }}
            animate={{ top: '100%' }}
            transition={{ duration: 1.5, ease: 'easeInOut' }}
          />

          {/* Vertical scan line */}
          <motion.div
            className="absolute top-0 bottom-0 w-[2px] z-10"
            style={{
              background: 'linear-gradient(180deg, transparent, #3B82F6, #60A5FA, #3B82F6, transparent)',
              boxShadow: '0 0 20px rgba(59,130,246,0.6), 0 0 60px rgba(59,130,246,0.3)',
            }}
            initial={{ left: '-2px' }}
            animate={{ left: '100%' }}
            transition={{ duration: 1.8, ease: 'easeInOut', delay: 0.2 }}
          />

          {/* Corner brackets */}
          {(['top-8 left-8', 'top-8 right-8', 'bottom-8 left-8', 'bottom-8 right-8'] as const).map((pos, i) => (
            <motion.div
              key={pos}
              className={`absolute ${pos} w-12 h-12`}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 0.5, scale: 1 }}
              transition={{ delay: 0.3 + i * 0.1, duration: 0.4 }}
            >
              <div
                className="w-full h-full"
                style={{
                  borderColor: '#F97316',
                  borderWidth: '2px',
                  borderStyle: 'solid',
                  borderRadius: '2px',
                  borderTopColor: pos.includes('bottom') ? 'transparent' : '#F97316',
                  borderBottomColor: pos.includes('top') ? 'transparent' : '#F97316',
                  borderLeftColor: pos.includes('right') ? 'transparent' : '#F97316',
                  borderRightColor: pos.includes('left') ? 'transparent' : '#F97316',
                }}
              />
            </motion.div>
          ))}

          {/* Concentric rings behind logo */}
          {[120, 180, 260].map((size, i) => (
            <motion.div
              key={size}
              className="absolute rounded-full border"
              style={{
                width: size,
                height: size,
                borderColor: i === 0 ? 'rgba(249,115,22,0.25)' : i === 1 ? 'rgba(249,115,22,0.12)' : 'rgba(59,130,246,0.08)',
              }}
              initial={{ opacity: 0, scale: 0.3 }}
              animate={
                phase === 'burst'
                  ? { opacity: 0, scale: 3 }
                  : { opacity: 1, scale: 1 }
              }
              transition={
                phase === 'burst'
                  ? { duration: 0.6, delay: i * 0.08 }
                  : { delay: 0.8 + i * 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }
              }
            />
          ))}

          {/* Logo */}
          <motion.img
            src={prismLogoDark}
            alt="Prism"
            className="relative z-20 w-20 h-20 object-contain"
            initial={{ opacity: 0, scale: 0.3, rotateY: 90 }}
            animate={
              phase === 'burst'
                ? { opacity: 0, scale: 2, rotateY: 0 }
                : { opacity: 1, scale: 1, rotateY: 0 }
            }
            transition={
              phase === 'burst'
                ? { duration: 0.5 }
                : { delay: 0.9, duration: 0.8, ease: [0.22, 1, 0.36, 1] }
            }
          />

          {/* Glow behind logo */}
          <motion.div
            className="absolute z-10 rounded-full"
            style={{
              width: 200,
              height: 200,
              background: 'radial-gradient(circle, rgba(249,115,22,0.2) 0%, transparent 70%)',
            }}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={
              phase === 'burst'
                ? { opacity: 0, scale: 4 }
                : { opacity: 1, scale: 1 }
            }
            transition={
              phase === 'burst'
                ? { duration: 0.6 }
                : { delay: 0.8, duration: 0.6 }
            }
          />

          {/* Text: PRISM INTELLIGENCE */}
          <motion.div
            className="absolute z-20 flex flex-col items-center gap-2"
            style={{ top: 'calc(50% + 60px)' }}
            initial={{ opacity: 0 }}
            animate={
              phase === 'text' || phase === 'burst'
                ? phase === 'burst'
                  ? { opacity: 0, y: -20 }
                  : { opacity: 1, y: 0 }
                : { opacity: 0, y: 20 }
            }
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <span
              className="text-xs tracking-[0.5em] font-medium"
              style={{ color: '#F97316' }}
            >
              PRISM INTELLIGENCE
            </span>
            <motion.span
              className="text-[10px] tracking-[0.3em] text-white/40"
              initial={{ width: 0 }}
              animate={{ width: 'auto' }}
              transition={{ delay: 0.3, duration: 0.5 }}
            >
              INITIALIZING SYSTEMS
            </motion.span>

            {/* Loading bar */}
            <div className="w-48 h-[2px] bg-white/10 rounded-full mt-2 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #F97316, #FB923C)' }}
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ delay: 0.2, duration: 1.2, ease: 'easeInOut' }}
              />
            </div>
          </motion.div>

          {/* Burst flash on exit */}
          {phase === 'burst' && (
            <motion.div
              className="absolute inset-0 z-30"
              style={{
                background: 'radial-gradient(circle at center, rgba(249,115,22,0.3) 0%, transparent 60%)',
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.8 }}
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
