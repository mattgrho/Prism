import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AlertTriangle, Trash2, Shield, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface DataPurgeManagerProps {
  userId: string;
}

interface PurgeCounts {
  jobs: number;
  proposals: number;
  supplements: number;
}

export const DataPurgeManager = ({ userId }: DataPurgeManagerProps) => {
  const [cutoffDate, setCutoffDate] = useState('');
  const [includeJobs, setIncludeJobs] = useState(true);
  const [includeProposals, setIncludeProposals] = useState(true);
  const [includeSupplements, setIncludeSupplements] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [purgeCounts, setPurgeCounts] = useState<PurgeCounts | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const scanForRecords = async () => {
    if (!cutoffDate) {
      toast.error('Please select a cutoff date');
      return;
    }

    setIsScanning(true);
    setPurgeCounts(null);

    try {
      const cutoff = new Date(cutoffDate).toISOString();
      const counts: PurgeCounts = { jobs: 0, proposals: 0, supplements: 0 };

      if (includeJobs) {
        const { count, error } = await supabase
          .from('jobs')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .lt('last_saved', cutoff);
        if (error) throw error;
        counts.jobs = count || 0;
      }

      if (includeProposals) {
        const { count, error } = await supabase
          .from('retail_proposals')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .lt('last_saved', cutoff);
        if (error) throw error;
        counts.proposals = count || 0;
      }

      if (includeSupplements) {
        const { count, error } = await supabase
          .from('supplement_estimates')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .lt('last_saved', cutoff);
        if (error) throw error;
        counts.supplements = count || 0;
      }

      setPurgeCounts(counts);
      const total = counts.jobs + counts.proposals + counts.supplements;
      if (total === 0) {
        toast.info('No records found before that date');
      }
    } catch (error: any) {
      console.error('Scan error:', error);
      toast.error('Failed to scan records');
    } finally {
      setIsScanning(false);
    }
  };

  const handlePurge = async () => {
    setShowConfirm(false);
    setIsDeleting(true);

    try {
      const cutoff = new Date(cutoffDate).toISOString();
      let totalDeleted = 0;

      if (includeJobs && purgeCounts && purgeCounts.jobs > 0) {
        const { error } = await supabase
          .from('jobs')
          .delete()
          .eq('user_id', userId)
          .lt('last_saved', cutoff);
        if (error) throw error;
        totalDeleted += purgeCounts.jobs;
      }

      if (includeProposals && purgeCounts && purgeCounts.proposals > 0) {
        const { error } = await supabase
          .from('retail_proposals')
          .delete()
          .eq('user_id', userId)
          .lt('last_saved', cutoff);
        if (error) throw error;
        totalDeleted += purgeCounts.proposals;
      }

      if (includeSupplements && purgeCounts && purgeCounts.supplements > 0) {
        const { error } = await supabase
          .from('supplement_estimates')
          .delete()
          .eq('user_id', userId)
          .lt('last_saved', cutoff);
        if (error) throw error;
        totalDeleted += purgeCounts.supplements;
      }

      toast.success(`Successfully purged ${totalDeleted} record${totalDeleted !== 1 ? 's' : ''}`);
      setPurgeCounts(null);
      setCutoffDate('');
    } catch (error: any) {
      console.error('Purge error:', error);
      toast.error(`Purge failed: ${error.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const totalCount = purgeCounts
    ? purgeCounts.jobs + purgeCounts.proposals + purgeCounts.supplements
    : 0;

  const noneSelected = !includeJobs && !includeProposals && !includeSupplements;

  return (
    <>
      <Card className="border-destructive/30">
        <CardHeader className="flex flex-row items-center gap-3">
          <Shield className="w-5 h-5 text-destructive flex-shrink-0" />
          <div>
            <CardTitle className="text-lg">Data Purge Tool</CardTitle>
            <CardDescription>Bulk-delete old estimates and proposals to reduce stored personal information</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
              <p className="text-xs text-destructive">
                <strong>Warning:</strong> This action permanently deletes records and cannot be undone. 
                Deleted estimates, proposals, and their associated data (including any PII) will be removed from the system entirely.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-foreground">Delete records last saved before:</label>
            <Input
              type="date"
              value={cutoffDate}
              onChange={(e) => {
                setCutoffDate(e.target.value);
                setPurgeCounts(null);
              }}
              max={new Date().toISOString().split('T')[0]}
              className="max-w-xs"
            />
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-foreground">Record types to include:</label>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={includeJobs} onCheckedChange={(v) => { setIncludeJobs(!!v); setPurgeCounts(null); }} />
                <span>Extracta Estimates (insurance)</span>
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={includeProposals} onCheckedChange={(v) => { setIncludeProposals(!!v); setPurgeCounts(null); }} />
                <span>Axiom Proposals (retail)</span>
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={includeSupplements} onCheckedChange={(v) => { setIncludeSupplements(!!v); setPurgeCounts(null); }} />
                <span>Supplement Estimates</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={scanForRecords}
              disabled={!cutoffDate || noneSelected || isScanning}
              variant="outline"
              className="flex items-center gap-2"
            >
              {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
              {isScanning ? 'Scanning...' : 'Scan Records'}
            </Button>

            {purgeCounts && totalCount > 0 && (
              <Button
                onClick={() => setShowConfirm(true)}
                disabled={isDeleting}
                variant="destructive"
                className="flex items-center gap-2"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {isDeleting ? 'Purging...' : `Purge ${totalCount} Record${totalCount !== 1 ? 's' : ''}`}
              </Button>
            )}
          </div>

          {purgeCounts && (
            <div className="bg-muted rounded-lg p-4 text-sm space-y-1">
              <p className="font-semibold text-foreground">Records found before {new Date(cutoffDate).toLocaleDateString()}:</p>
               {includeJobs && <p className="text-muted-foreground">• Extracta Estimates: <strong className="text-foreground">{purgeCounts.jobs}</strong></p>}
               {includeProposals && <p className="text-muted-foreground">• Axiom Proposals: <strong className="text-foreground">{purgeCounts.proposals}</strong></p>}
              {includeSupplements && <p className="text-muted-foreground">• Supplement Estimates: <strong className="text-foreground">{purgeCounts.supplements}</strong></p>}
              <p className="font-semibold text-foreground pt-1">Total: {totalCount}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Data Purge</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to permanently delete <strong>{totalCount}</strong> record{totalCount !== 1 ? 's' : ''} last 
              saved before <strong>{cutoffDate ? new Date(cutoffDate).toLocaleDateString() : ''}</strong>. 
              This action cannot be undone and all associated data (including any personal information) will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePurge} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Permanently Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
