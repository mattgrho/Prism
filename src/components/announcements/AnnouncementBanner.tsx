import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles } from 'lucide-react';

const ANNOUNCEMENT_ID = 'prism-rebrand-2026';
const ANNOUNCEMENT_EXPIRY = new Date('2026-03-25T12:00:00Z').getTime(); // 24h window

export const AnnouncementBanner = () => {
  const [dismissed, setDismissed] = useState(() => {
    if (Date.now() > ANNOUNCEMENT_EXPIRY) return true;
    return localStorage.getItem(`announcement-dismissed-${ANNOUNCEMENT_ID}`) === 'true';
  });

  if (dismissed) return null;

  const handleDismiss = () => {
    localStorage.setItem(`announcement-dismissed-${ANNOUNCEMENT_ID}`, 'true');
    setDismissed(true);
  };

  return (
    <AnimatePresence>
      {!dismissed && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-accent/10 border-b border-primary/20">
            <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-center gap-3 text-center">
              <motion.div
                animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
              >
                <Sparkles className="w-5 h-5 text-primary shrink-0" />
              </motion.div>
              <p className="text-sm text-foreground font-medium">
                <span className="font-bold text-primary">Big News!</span>{' '}
                We've rebranded to{' '}
                <span className="font-display font-bold text-primary">Prism Intelligence</span>{' '}
                — same powerful platform, bold new identity. All your data and workflows are untouched.
              </p>
              <button
                onClick={handleDismiss}
                className="shrink-0 p-1 rounded-full hover:bg-primary/10 transition-colors text-muted-foreground hover:text-foreground"
                aria-label="Dismiss announcement"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
