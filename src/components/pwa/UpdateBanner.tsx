import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw } from 'lucide-react';

interface UpdateBannerProps {
  show: boolean;
  onUpdate: () => void;
}

export const UpdateBanner = ({ show, onUpdate }: UpdateBannerProps) => (
  <AnimatePresence>
    {show && (
      <motion.div
        initial={{ y: -48, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -48, opacity: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 inset-x-0 z-[100] flex items-center justify-center gap-3 bg-primary px-4 py-2.5 text-primary-foreground text-sm font-medium shadow-lg"
      >
        <RefreshCw className="w-4 h-4 animate-spin" />
        <span>A new version is available</span>
        <button
          onClick={onUpdate}
          className="ml-1 rounded-full bg-primary-foreground/20 hover:bg-primary-foreground/30 px-3 py-0.5 text-xs font-bold uppercase tracking-wide transition-colors"
        >
          Update Now
        </button>
      </motion.div>
    )}
  </AnimatePresence>
);
