import { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { motion, AnimatePresence } from 'framer-motion';
import { JobData } from '@/lib/constants';
import { useJobs } from '@/hooks/useJobs';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Plus, Trash2, FileText, Loader2 } from 'lucide-react';

interface DashboardProps {
  user: User;
  onOpenJob: (job: JobData) => void;
  onNewJob: () => void;
}

const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  visible: (i: number) => ({
    opacity: 1, y: 0, scale: 1,
    transition: { delay: i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  }),
  exit: { opacity: 0, scale: 0.9, transition: { duration: 0.3 } },
};

export const Dashboard = ({ user, onOpenJob, onNewJob }: DashboardProps) => {
  const { jobs, isLoading, deleteJob } = useJobs(user.id);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDeleteJob = async (e: React.MouseEvent, jobId: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this estimate?')) {
      setDeletingId(jobId);
      const { error } = await deleteJob(jobId);
      if (!error) {
        setTimeout(() => setDeletingId(null), 500);
      } else {
        setDeletingId(null);
      }
    }
  };

  return (
    <div className="p-3 sm:p-4 md:p-8 w-full h-full flex flex-col bg-background overflow-x-hidden">
      <motion.header
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-4 sm:mb-6"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <h1 className="text-xl sm:text-2xl font-display font-bold text-primary">My Estimates</h1>
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
          <Button
            onClick={onNewJob}
            variant="gold"
            className="flex items-center gap-2 px-3 sm:px-4 py-2 text-sm sm:text-base w-full sm:w-auto justify-center"
          >
            <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Create New Estimate</span>
          </Button>
        </motion.div>
      </motion.header>

      {isLoading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" text="Loading your estimates..." />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 overflow-y-auto">
        <AnimatePresence mode="popLayout">
          {jobs.length === 0 && !isLoading && (
            <motion.div
              className="col-span-full text-center py-12"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                <FileText className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
              </motion.div>
              <p className="text-muted-foreground">
                No estimates found. Click 'Create New Estimate' to get started!
              </p>
              <p className="text-sm text-muted-foreground/80 mt-2">
                Paste any estimate (roof, interior, exterior, etc.) to break it down by trade.
              </p>
            </motion.div>
          )}

          {jobs.map((job, i) => (
            <motion.div
              key={job.id}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              layout
              whileHover={{ y: -6, boxShadow: '0 20px 40px -12px rgba(0,0,0,0.15)' }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="bg-card p-5 rounded-lg border border-border border-l-4 border-l-primary relative cursor-pointer"
              onClick={() => onOpenJob(job)}
            >
              <h3 className="text-lg font-display font-semibold mb-1 truncate text-card-foreground">
                {job.title}
              </h3>
              <p className="text-xs text-muted-foreground mb-3">
                Last Saved: {new Date(job.lastSaved).toLocaleString()}
              </p>
              <p className="text-sm text-muted-foreground mb-4 h-12 overflow-hidden">
                {job.structuredResult?.summary?.substring(0, 80) || job.rawInput?.substring(0, 80)}...
              </p>
              <div className="flex justify-between items-center mt-2">
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenJob(job);
                  }}
                  size="sm"
                  variant="gold"
                  className="text-sm rounded-full"
                >
                  View/Edit
                </Button>
                <motion.button
                  onClick={(e) => handleDeleteJob(e, job.id)}
                  disabled={deletingId === job.id}
                  className="text-sm text-destructive hover:text-destructive/80 ml-2 p-1 disabled:opacity-50 transition-colors"
                  title="Delete Estimate"
                  whileHover={{ scale: 1.15 }}
                  whileTap={{ scale: 0.9 }}
                >
                  {deletingId === job.id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Trash2 className="w-5 h-5" />
                  )}
                </motion.button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
