import { motion } from 'framer-motion';

interface ModuleIconProps {
  className?: string;
  size?: number;
}

/* ── Extracta: magnifying glass scanning a document ── */
export const ExtractaIcon = ({ size = 32 }: ModuleIconProps) => (
  <motion.svg viewBox="0 0 48 48" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="extractaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
      <filter id="extractaGlow">
        <feGaussianBlur stdDeviation="1.5" result="blur" />
        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
    {/* Document */}
    <motion.rect x="8" y="6" width="22" height="30" rx="3" stroke="url(#extractaGrad)" strokeWidth="2" fill="none"
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: 'easeOut' }}
    />
    {/* Scan lines on doc */}
    {[14, 20, 26].map((y, i) => (
      <motion.line key={y} x1="13" y1={y} x2="25" y2={y} stroke="#60A5FA" strokeWidth="1.5" strokeLinecap="round" opacity={0.5}
        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.5 + i * 0.15, duration: 0.4 }}
        style={{ transformOrigin: '13px 0' }}
      />
    ))}
    {/* Magnifying glass */}
    <motion.circle cx="33" cy="30" r="8" stroke="url(#extractaGrad)" strokeWidth="2.5" fill="none" filter="url(#extractaGlow)"
      animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.line x1="39" y1="36" x2="44" y2="41" stroke="#3B82F6" strokeWidth="2.5" strokeLinecap="round"
      animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    />
    {/* Scanning pulse */}
    <motion.circle cx="33" cy="30" r="8" stroke="#60A5FA" strokeWidth="1" fill="none"
      animate={{ r: [8, 14], opacity: [0.5, 0] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
    />
  </motion.svg>
);

/* ── Axiom: geometric structure / blueprint grid ── */
export const AxiomIcon = ({ size = 32 }: ModuleIconProps) => (
  <motion.svg viewBox="0 0 48 48" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="axiomGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FB923C" />
        <stop offset="100%" stopColor="#F97316" />
      </linearGradient>
    </defs>
    {/* Grid / blueprint lines */}
    <motion.rect x="6" y="6" width="36" height="36" rx="4" stroke="url(#axiomGrad)" strokeWidth="2" fill="none"
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: 'easeOut' }}
    />
    <motion.line x1="6" y1="18" x2="42" y2="18" stroke="#FB923C" strokeWidth="1.5" opacity={0.6}
      initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.4, duration: 0.5 }} style={{ transformOrigin: '6px 0' }}
    />
    <motion.line x1="6" y1="30" x2="42" y2="30" stroke="#FB923C" strokeWidth="1.5" opacity={0.6}
      initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.5, duration: 0.5 }} style={{ transformOrigin: '6px 0' }}
    />
    <motion.line x1="18" y1="6" x2="18" y2="42" stroke="#FB923C" strokeWidth="1.5" opacity={0.6}
      initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.6, duration: 0.5 }} style={{ transformOrigin: '0 6px' }}
    />
    <motion.line x1="30" y1="6" x2="30" y2="42" stroke="#FB923C" strokeWidth="1.5" opacity={0.6}
      initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.7, duration: 0.5 }} style={{ transformOrigin: '0 6px' }}
    />
    {/* Checkmark in center cell */}
    <motion.path d="M21 24 L24 27 L29 21" stroke="#F97316" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1, duration: 0.5 }}
    />
    {/* Corner dots */}
    {[[18,18],[30,18],[18,30],[30,30]].map(([cx,cy], i) => (
      <motion.circle key={i} cx={cx} cy={cy} r="2" fill="#F97316"
        initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.8 + i * 0.1, type: 'spring', stiffness: 300 }}
      />
    ))}
  </motion.svg>
);

/* ── Kratos GPT: brain / neural network ── */
export const KratosIcon = ({ size = 32 }: ModuleIconProps) => (
  <motion.svg viewBox="0 0 48 48" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="kratosGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#10B981" />
      </linearGradient>
      <filter id="kratosGlow">
        <feGaussianBlur stdDeviation="1" result="blur" />
        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
    {/* Brain outline */}
    <motion.path
      d="M24 6C18 6 14 10 14 14C10 14 8 18 8 22C8 26 10 28 12 29C12 33 14 36 18 38C20 40 22 42 24 42C26 42 28 40 30 38C34 36 36 33 36 29C38 28 40 26 40 22C40 18 38 14 34 14C34 10 30 6 24 6Z"
      stroke="url(#kratosGrad)" strokeWidth="2" fill="none" filter="url(#kratosGlow)"
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.5, ease: 'easeOut' }}
    />
    {/* Neural nodes */}
    {[[20,16],[28,16],[16,24],[24,24],[32,24],[20,32],[28,32]].map(([cx,cy], i) => (
      <motion.circle key={i} cx={cx} cy={cy} r="2" fill="#10B981"
        initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }}
        transition={{ delay: 1 + i * 0.1, duration: 0.4 }}
      />
    ))}
    {/* Neural connections */}
    {[
      [20,16,16,24],[28,16,32,24],[20,16,24,24],[28,16,24,24],
      [16,24,20,32],[32,24,28,32],[24,24,20,32],[24,24,28,32],
    ].map(([x1,y1,x2,y2], i) => (
      <motion.line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#34D399" strokeWidth="1" opacity={0.4}
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.2 + i * 0.05, duration: 0.3 }}
      />
    ))}
    {/* Pulse on center node */}
    <motion.circle cx="24" cy="24" r="2" fill="none" stroke="#34D399" strokeWidth="1"
      animate={{ r: [2, 8], opacity: [0.6, 0] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
    />
  </motion.svg>
);

/* ── Prometheus: flame / energy bolt ── */
export const PrometheusIcon = ({ size = 32 }: ModuleIconProps) => (
  <motion.svg viewBox="0 0 48 48" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="prometheusGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#A78BFA" />
        <stop offset="100%" stopColor="#8B5CF6" />
      </linearGradient>
      <filter id="prometheusGlow">
        <feGaussianBlur stdDeviation="2" result="blur" />
        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
    {/* Flame / fire shape */}
    <motion.path
      d="M24 4C24 4 14 16 14 26C14 32 18 38 24 40C30 38 34 32 34 26C34 16 24 4 24 4Z"
      stroke="url(#prometheusGrad)" strokeWidth="2" fill="none" filter="url(#prometheusGlow)"
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }}
    />
    {/* Inner flame */}
    <motion.path
      d="M24 18C24 18 20 24 20 28C20 31 22 34 24 35C26 34 28 31 28 28C28 24 24 18 24 18Z"
      fill="#8B5CF6" opacity={0.3}
      initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 0.3 }}
      transition={{ delay: 0.8, duration: 0.6 }}
    />
    {/* Center energy core */}
    <motion.circle cx="24" cy="28" r="3" fill="#A78BFA" filter="url(#prometheusGlow)"
      animate={{ scale: [1, 1.3, 1], opacity: [0.8, 1, 0.8] }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    />
    {/* Rising sparks */}
    {[[-4, 0], [4, -2], [0, 2]].map(([dx, dy], i) => (
      <motion.circle key={i} cx={24 + dx} cy={14 + dy} r="1" fill="#A78BFA"
        animate={{ y: [-2, -8], opacity: [0.8, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.5, ease: 'easeOut' }}
      />
    ))}
  </motion.svg>
);

/* ── Arcane University: open book with knowledge rays ── */
export const ArcaneUIcon = ({ size = 32 }: ModuleIconProps) => (
  <motion.svg viewBox="0 0 48 48" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="arcaneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F87171" />
        <stop offset="100%" stopColor="#EF4444" />
      </linearGradient>
    </defs>
    {/* Open book - left page */}
    <motion.path d="M24 14C24 14 18 10 8 10V38C18 38 24 42 24 42" stroke="url(#arcaneGrad)" strokeWidth="2" fill="none"
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }}
    />
    {/* Open book - right page */}
    <motion.path d="M24 14C24 14 30 10 40 10V38C30 38 24 42 24 42" stroke="url(#arcaneGrad)" strokeWidth="2" fill="none"
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, delay: 0.1 }}
    />
    {/* Text lines left */}
    {[20, 24, 28, 32].map((y, i) => (
      <motion.line key={`l${i}`} x1="12" y1={y} x2={20 - i} y2={y} stroke="#F87171" strokeWidth="1" strokeLinecap="round" opacity={0.4}
        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.8 + i * 0.1, duration: 0.3 }}
        style={{ transformOrigin: '12px 0' }}
      />
    ))}
    {/* Text lines right */}
    {[20, 24, 28, 32].map((y, i) => (
      <motion.line key={`r${i}`} x1="28" y1={y} x2={36 + i} y2={y} stroke="#F87171" strokeWidth="1" strokeLinecap="round" opacity={0.4}
        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.9 + i * 0.1, duration: 0.3 }}
        style={{ transformOrigin: '28px 0' }}
      />
    ))}
    {/* Knowledge rays from top of book */}
    {[-8, 0, 8].map((dx, i) => (
      <motion.line key={i} x1={24 + dx} y1="8" x2={24 + dx * 1.5} y2="2" stroke="#EF4444" strokeWidth="1.5" strokeLinecap="round"
        animate={{ opacity: [0.3, 0.8, 0.3] }}
        transition={{ duration: 2, repeat: Infinity, delay: i * 0.3, ease: 'easeInOut' }}
      />
    ))}
  </motion.svg>
);
