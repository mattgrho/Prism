import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EG_PRIMARY_PURPLE } from '@/lib/constants';
import { Activity, FileText, RefreshCw, User } from 'lucide-react';
import { toast } from 'sonner';

interface UserProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
}

interface UserJob {
  id: string;
  title: string;
  raw_input: string;
  structured_result: any;
  created_at: string;
  last_saved: string;
  saved_pdf_path: string | null;
}

export const UserActivityViewer = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [userJobs, setUserJobs] = useState<UserJob[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, first_name, last_name')
        .order('email');

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUserJobs = async (userId: string) => {
    if (!userId) return;
    
    setIsLoadingJobs(true);
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUserJobs(data || []);
    } catch (error) {
      console.error('Error fetching user jobs:', error);
      toast.error('Failed to load user activity');
    } finally {
      setIsLoadingJobs(false);
    }
  };

  const handleUserSelect = (userId: string) => {
    setSelectedUserId(userId);
    fetchUserJobs(userId);
  };

  const getDisplayName = (user: UserProfile) => {
    if (user.first_name || user.last_name) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim();
    }
    return user.email;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getJobStats = (job: UserJob) => {
    const hasRawInput = job.raw_input && job.raw_input.length > 0;
    const hasParsedData = job.structured_result && Object.keys(job.structured_result).length > 0;
    const hasPDF = !!job.saved_pdf_path;
    
    return { hasRawInput, hasParsedData, hasPDF };
  };

  const selectedUser = users.find(u => u.id === selectedUserId);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-semibold text-foreground">User Activity</h2>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        View activity for any user including extracted PDFs, parsed text, and saved estimates.
      </p>

      <div className="flex items-center gap-4">
        <div className="flex-1 max-w-md">
          <Select value={selectedUserId} onValueChange={handleUserSelect}>
            <SelectTrigger>
              <SelectValue placeholder="Select a user to view activity" />
            </SelectTrigger>
            <SelectContent>
              {users.map(user => (
                <SelectItem key={user.id} value={user.id}>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    <span>{getDisplayName(user)}</span>
                    <span className="text-muted-foreground text-xs">({user.email})</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            fetchUsers();
            if (selectedUserId) fetchUserJobs(selectedUserId);
          }}
          disabled={isLoading || isLoadingJobs}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading || isLoadingJobs ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {selectedUser && (
        <div className="mt-6">
          <div className="flex items-center gap-2 mb-4 p-3 bg-muted rounded-lg">
            <User className="w-5 h-5 text-primary" />
            <div>
              <p className="font-semibold text-foreground">{getDisplayName(selectedUser)}</p>
              <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
            </div>
          </div>

          {isLoadingJobs ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="md" text="Loading activity..." />
            </div>
          ) : userJobs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No estimates found for this user.</p>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Estimate Title</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Last Saved</TableHead>
                    <TableHead className="text-center">Extracted Text</TableHead>
                    <TableHead className="text-center">Parsed Data</TableHead>
                    <TableHead className="text-center">PDF Saved</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {userJobs.map(job => {
                    const stats = getJobStats(job);
                    return (
                      <TableRow key={job.id}>
                        <TableCell className="font-medium">{job.title}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(job.created_at)}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(job.last_saved)}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
                            stats.hasRawInput 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-muted text-muted-foreground'
                          }`}>
                            {stats.hasRawInput ? '✓' : '—'}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
                            stats.hasParsedData 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-muted text-muted-foreground'
                          }`}>
                            {stats.hasParsedData ? '✓' : '—'}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
                            stats.hasPDF 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-muted text-muted-foreground'
                          }`}>
                            {stats.hasPDF ? '✓' : '—'}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="mt-4 p-4 bg-muted/50 rounded-lg">
            <h4 className="font-semibold text-sm mb-2">Summary</h4>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-primary">{userJobs.length}</p>
                <p className="text-xs text-muted-foreground">Total Estimates</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">
                  {userJobs.filter(j => getJobStats(j).hasParsedData).length}
                </p>
                <p className="text-xs text-muted-foreground">Parsed</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">
                  {userJobs.filter(j => getJobStats(j).hasPDF).length}
                </p>
                <p className="text-xs text-muted-foreground">PDFs Saved</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
