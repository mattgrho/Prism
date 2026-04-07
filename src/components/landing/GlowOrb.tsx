import { motion } from 'framer-motion';

interface GlowOrbProps {
  color?: string;
  size?: number;
  x?: string;
  y?: string;
  delay?: number;
  duration?: number;
}

export const GlowOrb = ({
  color = 'rgba(249,115,22,0.15)',
  size = 400,
  x = '50%',
  y = '50%',
  delay = 0,
  duration = 8,
}: GlowOrbProps) => (
  <motion.div
    className="absolute rounded-full pointer-events-none"
    style={{
      width: size,
      height: size,
      left: x,
      top: y,
      background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
      transform: 'translate(-50%, -50%)',
    }}
    animate={{
      scale: [1, 1.3, 1],
      opacity: [0.4, 0.7, 0.4],
    }}
    transition={{
      duration,
      repeat: Infinity,
      ease: 'easeInOut',
      delay,
    }}
  />
);
