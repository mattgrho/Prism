import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Client {
  id: string;
  user_id: string;
  company_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  insurance_carrier: string | null;
  claim_number: string | null;
  policy_number: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ClientDocument {
  id: string;
  client_id: string;
  user_id: string;
  company_id: string | null;
  file_path: string;
  file_name: string;
  file_type: string;
  description: string | null;
  created_at: string;
}

export function useClients(userId: string | undefined) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchClients = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Failed to load clients:', error);
    } else {
      setClients((data as unknown as Client[]) || []);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  const createClient = useCallback(async (client: Partial<Client>) => {
    if (!userId) return null;
    const { data, error } = await supabase
      .from('clients')
      .insert({ ...client, user_id: userId } as never)
      .select()
      .single();

    if (error) {
      toast.error('Failed to create client');
      return null;
    }
    toast.success('Client created');
    await fetchClients();
    return data as unknown as Client;
  }, [userId, fetchClients]);

  const updateClient = useCallback(async (id: string, updates: Partial<Client>) => {
    const { error } = await supabase
      .from('clients')
      .update({ ...updates, updated_at: new Date().toISOString() } as never)
      .eq('id', id);

    if (error) {
      toast.error('Failed to update client');
      return false;
    }
    await fetchClients();
    return true;
  }, [fetchClients]);

  const deleteClient = useCallback(async (id: string) => {
    const { error } = await supabase
      .from('clients')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Failed to delete client');
      return false;
    }
    toast.success('Client deleted');
    await fetchClients();
    return true;
  }, [fetchClients]);

  // Fetch documents for a client
  const fetchDocuments = useCallback(async (clientId: string): Promise<ClientDocument[]> => {
    const { data, error } = await supabase
      .from('client_documents')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to load documents:', error);
      return [];
    }
    return (data as unknown as ClientDocument[]) || [];
  }, []);

  // Upload a document for a client
  const uploadDocument = useCallback(async (
    clientId: string,
    file: File,
    description?: string
  ): Promise<ClientDocument | null> => {
    if (!userId) return null;

    const ext = file.name.split('.').pop() || 'bin';
    const filePath = `${userId}/${clientId}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('client-documents')
      .upload(filePath, file);

    if (uploadError) {
      toast.error('Failed to upload file');
      return null;
    }

    const fileType = file.type.startsWith('image/') ? 'photo' : 
                     file.type === 'application/pdf' ? 'pdf' : 'document';

    // Get user's company_id
    const { data: uc } = await supabase
      .from('user_companies')
      .select('company_id')
      .eq('user_id', userId)
      .limit(1)
      .maybeSingle();

    const { data, error } = await supabase
      .from('client_documents')
      .insert({
        client_id: clientId,
        user_id: userId,
        company_id: uc?.company_id || null,
        file_path: filePath,
        file_name: file.name,
        file_type: fileType,
        description: description || null,
      } as never)
      .select()
      .single();

    if (error) {
      toast.error('Failed to save document record');
      return null;
    }
    toast.success('Document uploaded');
    return data as unknown as ClientDocument;
  }, [userId]);

  const deleteDocument = useCallback(async (doc: ClientDocument) => {
    // Delete from storage
    await supabase.storage.from('client-documents').remove([doc.file_path]);
    // Delete record
    const { error } = await supabase
      .from('client_documents')
      .delete()
      .eq('id', doc.id);

    if (error) {
      toast.error('Failed to delete document');
      return false;
    }
    toast.success('Document deleted');
    return true;
  }, []);

  // Fetch linked records for a client
  const fetchLinkedRecords = useCallback(async (clientId: string) => {
    const [jobsRes, supplementsRes, atlantisRes, prismRes, retailRes] = await Promise.all([
      supabase.from('jobs').select('id, title, created_at').eq('client_id', clientId).order('created_at', { ascending: false }),
      supabase.from('supplement_estimates').select('id, title, created_at').eq('client_id', clientId).order('created_at', { ascending: false }),
      supabase.from('atlantis_supplements').select('id, carrier, total_supplement_value, created_at, status').eq('client_id', clientId).order('created_at', { ascending: false }),
      supabase.from('kronos_sessions').select('id, carrier, mode, created_at').eq('client_id', clientId).order('created_at', { ascending: false }),
      supabase.from('retail_proposals').select('id, title, created_at').eq('client_id', clientId).order('created_at', { ascending: false }),
    ]);

    return {
      jobs: jobsRes.data || [],
      supplements: supplementsRes.data || [],
      atlantis: atlantisRes.data || [],
      prism: prismRes.data || [],
      retail: retailRes.data || [],
    };
  }, []);

  return {
    clients,
    loading,
    fetchClients,
    createClient,
    updateClient,
    deleteClient,
    fetchDocuments,
    uploadDocument,
    deleteDocument,
    fetchLinkedRecords,
  };
}
