import { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { JobData } from '@/lib/constants';
import { useJobs } from '@/hooks/useJobs';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Plus, Trash2, FileText, Loader2, Download, CheckSquare, Square } from 'lucide-react';
import { toast } from 'sonner';

interface InsuranceDashboardProps {
  user: User;
  onOpenJob: (job: JobData) => void;
  onNewJob: () => void;
}

export const InsuranceDashboard = ({
  user,
  onOpenJob,
  onNewJob
}: InsuranceDashboardProps) => {
  const { jobs, isLoading, deleteJob } = useJobs(user.id);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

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

  const toggleSelection = (jobId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(jobId)) {
        newSet.delete(jobId);
      } else {
        newSet.add(jobId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === jobs.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(jobs.map(j => j.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    const confirmMessage = `Are you sure you want to delete ${selectedIds.size} estimate${selectedIds.size > 1 ? 's' : ''}? This action cannot be undone.`;
    if (!window.confirm(confirmMessage)) return;
    
    setIsBulkDeleting(true);
    let successCount = 0;
    let errorCount = 0;
    
    for (const jobId of selectedIds) {
      const { error } = await deleteJob(jobId);
      if (!error) {
        successCount++;
      } else {
        errorCount++;
      }
    }
    
    setIsBulkDeleting(false);
    setSelectedIds(new Set());
    setIsSelectionMode(false);
    
    if (errorCount === 0) {
      toast.success(`Successfully deleted ${successCount} estimate${successCount > 1 ? 's' : ''}`);
    } else {
      toast.error(`Deleted ${successCount}, failed to delete ${errorCount} estimate${errorCount > 1 ? 's' : ''}`);
    }
  };

  const handleBulkExport = () => {
    if (selectedIds.size === 0) return;
    const selectedJobs = jobs.filter(j => selectedIds.has(j.id));
    const jobsWithPdf = selectedJobs.filter(j => j.savedPdfPath);
    
    if (jobsWithPdf.length === 0) {
      toast.error('None of the selected estimates have saved PDFs. Open each estimate and save a PDF first.');
      return;
    }
    
    jobsWithPdf.forEach(job => {
      if (job.savedPdfPath) {
        window.open(job.savedPdfPath, '_blank');
      }
    });
    
    toast.success(`Opened ${jobsWithPdf.length} PDF${jobsWithPdf.length > 1 ? 's' : ''} for download`);
    if (jobsWithPdf.length < selectedJobs.length) {
      toast.warning(`${selectedJobs.length - jobsWithPdf.length} estimate${selectedJobs.length - jobsWithPdf.length > 1 ? 's' : ''} had no saved PDF`);
    }
  };

  const exitSelectionMode = () => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-4 sm:mb-6">
        <h1 className="text-lg sm:text-xl md:text-2xl font-display font-bold text-foreground">My Projects</h1>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {isSelectionMode ? (
            <>
              <span className="text-xs sm:text-sm text-muted-foreground">
                {selectedIds.size} selected
              </span>
              <Button onClick={toggleSelectAll} variant="outline" size="sm" className="flex items-center gap-1.5 text-xs sm:text-sm">
                {selectedIds.size === jobs.length ? <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <CheckSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                <span className="hidden sm:inline">{selectedIds.size === jobs.length ? 'Deselect All' : 'Select All'}</span>
                <span className="sm:hidden">All</span>
              </Button>
              <Button onClick={handleBulkExport} variant="outline" size="sm" disabled={selectedIds.size === 0} className="flex items-center gap-1.5 text-xs sm:text-sm">
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Export ({selectedIds.size})</span>
                <span className="sm:hidden">{selectedIds.size}</span>
              </Button>
              <Button onClick={handleBulkDelete} variant="destructive" size="sm" disabled={selectedIds.size === 0 || isBulkDeleting} className="flex items-center gap-1.5 text-xs sm:text-sm">
                {isBulkDeleting ? <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                <span className="hidden sm:inline">Delete ({selectedIds.size})</span>
                <span className="sm:hidden">{selectedIds.size}</span>
              </Button>
              <Button onClick={exitSelectionMode} variant="ghost" size="sm" className="text-xs sm:text-sm">
                Cancel
              </Button>
            </>
          ) : (
            <>
              {jobs.length > 0 && (
                <Button onClick={() => setIsSelectionMode(true)} variant="outline" size="sm" className="flex items-center gap-1.5 text-xs sm:text-sm">
                  <CheckSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Select</span>
                </Button>
              )}
              <Button 
                onClick={onNewJob} 
                className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm flex-1 sm:flex-none justify-center bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>Create New</span>
              </Button>
            </>
          )}
        </div>
      </header>

      {isLoading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" text="Loading your estimates..." />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 overflow-y-auto">
        {jobs.length === 0 && !isLoading && (
          <div className="col-span-full text-center py-12">
            <FileText className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-foreground font-medium">
              No estimates found. Click 'Create New' to get started!
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Paste any estimate (roof, interior, exterior, etc.) to break it down by trade.
            </p>
          </div>
        )}

        {jobs.map(job => (
          <div
            key={job.id}
            className={`bg-card p-5 rounded-xl border border-border shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer ${
              isSelectionMode && selectedIds.has(job.id) ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => isSelectionMode ? toggleSelection(job.id) : onOpenJob(job)}
          >
            {isSelectionMode && (
              <div className="absolute top-3 right-3 z-10" onClick={e => toggleSelection(job.id, e)}>
                <Checkbox 
                  checked={selectedIds.has(job.id)} 
                  className="h-5 w-5 border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary" 
                />
              </div>
            )}
            
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-card-foreground truncate pr-6">
                  {job.title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {new Date(job.lastSaved).toLocaleDateString()}
                </p>
              </div>
            </div>
            
            <p className="text-sm text-muted-foreground mb-4 h-10 overflow-hidden line-clamp-2">
              {job.structuredResult?.summary?.substring(0, 80) || job.rawInput?.substring(0, 80)}...
            </p>
            
            <div className="flex justify-between items-center pt-3 border-t border-border">
              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenJob(job);
                }}
                size="sm"
                className="text-sm font-medium rounded-full bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                View/Edit
              </Button>
              {!isSelectionMode && (
                <button
                  onClick={(e) => handleDeleteJob(e, job.id)}
                  disabled={deletingId === job.id}
                  className="text-sm text-muted-foreground hover:text-destructive ml-2 p-2 disabled:opacity-50 transition-colors rounded-full hover:bg-destructive/10"
                  title="Delete Estimate"
                >
                  {deletingId === job.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
