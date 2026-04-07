import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useMasterAdmin = (currentUserId: string) => {
  const [isMasterAdmin, setIsMasterAdmin] = useState(false);
  const [masterAdminUserId, setMasterAdminUserId] = useState<string | null>(null);
  const [hasPin, setHasPin] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchMasterAdminData();
  }, [currentUserId]);

  const fetchMasterAdminData = async () => {
    setIsLoading(true);
    try {
      const { data: masterData } = await supabase
        .from('master_admin')
        .select('user_id')
        .limit(1)
        .single();

      if (masterData) {
        setMasterAdminUserId(masterData.user_id);
        setIsMasterAdmin(masterData.user_id === currentUserId);
      }

      const { data: pinData } = await supabase
        .from('admin_pins')
        .select('id, is_locked')
        .eq('user_id', currentUserId)
        .maybeSingle();

      setHasPin(!!pinData);
      setIsLocked(pinData?.is_locked ?? false);
    } catch (error) {
      console.error('Error fetching master admin data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const callPinApi = async (body: Record<string, any>) => {
    const { data, error } = await supabase.functions.invoke('admin-pin', { body });
    if (error) return { success: false, error: error.message };
    return data;
  };

  const setPin = async (pin: string): Promise<{ success: boolean; error?: string }> => {
    const result = await callPinApi({ action: 'set_pin', pin });
    if (result?.success) {
      setHasPin(true);
      setIsLocked(false);
    }
    return { success: result?.success ?? false, error: result?.error };
  };

  const verifyPin = async (pin: string): Promise<{ success: boolean; error?: string; locked?: boolean; attemptsRemaining?: number }> => {
    const result = await callPinApi({ action: 'verify_pin', pin });
    if (result?.locked) setIsLocked(true);
    return {
      success: result?.success ?? false,
      error: result?.error,
      locked: result?.locked,
      attemptsRemaining: result?.attempts_remaining,
    };
  };

  const unlockAdmin = async (targetUserId: string): Promise<{ success: boolean; error?: string }> => {
    const result = await callPinApi({ action: 'unlock_account', target_user_id: targetUserId });
    return { success: result?.success ?? false, error: result?.error };
  };

  const transferMasterAdmin = async (newMasterUserId: string): Promise<{ success: boolean; error?: string }> => {
    const result = await callPinApi({ action: 'transfer_master', target_user_id: newMasterUserId });
    if (result?.success) {
      setIsMasterAdmin(false);
      setMasterAdminUserId(newMasterUserId);
    }
    return { success: result?.success ?? false, error: result?.error };
  };

  return {
    isMasterAdmin,
    masterAdminUserId,
    hasPin,
    isLocked,
    isLoading,
    setPin,
    verifyPin,
    unlockAdmin,
    transferMasterAdmin,
    refetch: fetchMasterAdminData,
  };
};
