import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ArrowLeft, User as UserIcon, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { BillingManager } from '@/components/settings/BillingManager';

interface ProfileEditorProps {
  user: User;
  onBack: () => void;
}

export const ProfileEditor = ({ user, onBack }: ProfileEditorProps) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [user.id]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('first_name, last_name, email')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;
      
      if (data) {
        setFirstName(data.first_name || '');
        setLastName(data.last_name || '');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: firstName.trim() || null,
          last_name: lastName.trim() || null,
        })
        .eq('id', user.id);

      if (error) throw error;
      
      toast.success('Profile updated successfully');
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(`Failed to update profile: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" text="Loading profile..." />
      </div>
    );
  }

  return (
    <div className="dark p-4 md:p-8 w-full h-full flex flex-col bg-background">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-lg sm:text-2xl font-display font-bold text-primary">My Profile</h1>
        <Button
          onClick={onBack}
          variant="outline"
          className="px-3 py-2 text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4 sm:mr-2" />
          <span className="hidden sm:inline">Back to Dashboard</span>
        </Button>
      </header>

      <div className="space-y-6 max-w-lg">
        <div className="bg-card p-6 rounded-lg border border-border shadow-xl">
          <div className="flex items-center gap-2 mb-6">
            <UserIcon className="w-6 h-6 text-primary" />
            <h2 className="text-xl font-display font-semibold text-card-foreground">Profile Information</h2>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="email" className="text-sm font-medium text-muted-foreground">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                value={user.email || ''}
                disabled
                className="mt-1 opacity-50"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Email cannot be changed
              </p>
            </div>

            <div>
              <Label htmlFor="firstName" className="text-sm font-medium text-card-foreground">
                First Name
              </Label>
              <Input
                id="firstName"
                type="text"
                placeholder="Enter your first name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="lastName" className="text-sm font-medium text-card-foreground">
                Last Name
              </Label>
              <Input
                id="lastName"
                type="text"
                placeholder="Enter your last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-1"
              />
            </div>

            <Button
              onClick={handleSave}
              disabled={isSaving}
              variant="gold"
              className="w-full mt-6 font-bold"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="bg-card p-6 rounded-lg border border-border shadow-xl">
          <BillingManager />
        </div>
      </div>
    </div>
  );
};
