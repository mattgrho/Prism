import { motion } from 'framer-motion';

/** Animated SVG prism triangle inspired by the logo — nested triangles with glowing diamond */
export const PrismTriangle = ({ className = '', size = 300 }: { className?: string; size?: number }) => (
  <motion.svg
    viewBox="0 0 200 200"
    width={size}
    height={size}
    className={className}
    initial={{ opacity: 0, scale: 0.8 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
  >
    <defs>
      <linearGradient id="triGrad" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#92400E" />
        <stop offset="100%" stopColor="#F97316" />
      </linearGradient>
      <filter id="triGlow">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id="diamondGlow">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    {/* Outer triangle */}
    <motion.polygon
      points="100,20 180,170 20,170"
      fill="none"
      stroke="#F97316"
      strokeWidth="2.5"
      filter="url(#triGlow)"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 2, ease: 'easeInOut' }}
    />

    {/* Inner filled triangle */}
    <motion.polygon
      points="100,70 145,155 55,155"
      fill="url(#triGrad)"
      opacity={0.7}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 0.7 }}
      transition={{ duration: 1, delay: 0.8, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: '100px 130px' }}
    />

    {/* Glowing diamond */}
    <motion.polygon
      points="100,55 112,75 100,95 88,75"
      fill="#F97316"
      filter="url(#diamondGlow)"
      animate={{
        opacity: [0.6, 1, 0.6],
        scale: [1, 1.1, 1],
      }}
      transition={{
        duration: 3,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      style={{ transformOrigin: '100px 75px' }}
    />
  </motion.svg>
);
