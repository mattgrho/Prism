import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { JobData, DEFAULT_JOB_DATA, initialTradeStatus, StructuredResult } from '@/lib/constants';
import { toast } from 'sonner';
import { Json } from '@/integrations/supabase/types';

export const useJobs = (userId: string | undefined) => {
  const [jobs, setJobs] = useState<JobData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    const fetchJobs = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('jobs')
          .select('*')
          .eq('user_id', userId)
          .order('last_saved', { ascending: false });

        if (error) throw error;

        // Transform database format to app format
        const transformedJobs: JobData[] = (data || []).map(job => ({
          id: job.id,
          title: job.title,
          rawInput: job.raw_input,
          tradeInclusionStatus: (job.trade_inclusion_status as unknown as Record<string, boolean>) || initialTradeStatus,
          structuredResult: (job.structured_result as unknown as StructuredResult) || DEFAULT_JOB_DATA.structuredResult,
          lastSaved: job.last_saved,
          userId: job.user_id,
          savedPdfPath: job.saved_pdf_path,
        }));

        setJobs(transformedJobs);
      } catch (error) {
        console.error('Error fetching jobs:', error);
        toast.error('Failed to load jobs');
      } finally {
        setIsLoading(false);
      }
    };

    fetchJobs();

    // Set up realtime subscription
    const channel = supabase
      .channel('jobs_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'jobs',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchJobs();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const saveJob = useCallback(async (jobData: JobData) => {
    if (!userId) return { error: new Error('No user ID') };

    try {
      const { data, error } = await supabase
        .from('jobs')
        .upsert({
          id: jobData.id,
          user_id: userId,
          title: jobData.title,
          raw_input: jobData.rawInput,
          trade_inclusion_status: jobData.tradeInclusionStatus as unknown as Json,
          structured_result: jobData.structuredResult as unknown as Json,
          last_saved: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error saving job:', error);
      return { data: null, error };
    }
  }, [userId]);

  const deleteJob = useCallback(async (jobId: string) => {
    try {
      const { error } = await supabase
        .from('jobs')
        .delete()
        .eq('id', jobId);

      if (error) throw error;
      
      // Immediately remove from local state so UI updates
      setJobs(prev => prev.filter(job => job.id !== jobId));
      toast.success('Job deleted successfully');
      return { error: null };
    } catch (error) {
      console.error('Error deleting job:', error);
      toast.error('Failed to delete job');
      return { error };
    }
  }, []);

  const createNewJob = useCallback((): JobData => {
    return {
      ...DEFAULT_JOB_DATA,
      id: crypto.randomUUID(),
      title: `New Job - ${new Date().toLocaleDateString()}`,
      userId: userId || null,
      lastSaved: new Date().toISOString(),
    };
  }, [userId]);

  return {
    jobs,
    isLoading,
    saveJob,
    deleteJob,
    createNewJob,
  };
};
