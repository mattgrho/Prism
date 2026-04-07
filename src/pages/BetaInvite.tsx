import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { toast } from 'sonner';
import { CheckCircle, AlertTriangle, XCircle, Clock } from 'lucide-react';
import prismLogo from '@/assets/prism-logo-dark.png';

const MODULE_LABELS: Record<string, string> = {
  extracta: 'Extracta (Estimate Parser)',
  axiom: 'Axiom (Proposals & Supplements)',
  kratos_gpt: 'Kratos GPT (AI Adjuster Simulator)',
  prometheus: 'Prometheus (Autonomous Supplement Agent)',
};

type InviteState = 'loading' | 'valid' | 'accepted' | 'expired' | 'invalid';

interface InviteData {
  email: string;
  modules: string[];
  expires_at: string;
  status: string;
}

const BetaInvite = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [state, setState] = useState<InviteState>('loading');
  const [inviteData, setInviteData] = useState<InviteData | null>(null);
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setState('invalid');
      return;
    }
    validateToken();
  }, [token]);

  const validateToken = async () => {
    try {
      const res = await supabase.functions.invoke('accept-beta-invite', {
        body: { token, action: 'validate' },
      });

      if (res.error) {
        const status = res.error.message;
        if (status.includes('expired')) setState('expired');
        else if (status.includes('revoked')) setState('invalid');
        else setState('invalid');
        return;
      }

      const data = res.data;
      if (data?.valid) {
        if (data.status === 'accepted') {
          setState('accepted');
        } else {
          setInviteData(data);
          setState('valid');
        }
      } else if (data?.error) {
        if (data.error.includes('expired')) setState('expired');
        else setState('invalid');
      } else {
        setState('invalid');
      }
    } catch {
      setState('invalid');
    }
  };

  const handleCreateAccount = async () => {
    if (!inviteData || !token) return;
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: inviteData.email,
        password,
      });

      if (signUpError) {
        if (signUpError.message.includes('already registered')) {
          setErrorMessage('This email is already registered. Please sign in instead.');
          setState('accepted');
          return;
        }
        throw signUpError;
      }

      if (signUpData.user) {
        // Activate the beta invite
        await supabase.functions.invoke('accept-beta-invite', {
          body: { token, user_id: signUpData.user.id, action: 'activate' },
        });

        toast.success('Account created! Welcome to the Prism beta.');
        navigate('/app');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create account';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const expiresFormatted = inviteData?.expires_at
    ? new Date(inviteData.expires_at).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#060E1A] to-[#0F1D32] p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <img src={prismLogo} alt="Prism" className="w-12 h-12 mx-auto mb-3 object-contain" />
          <h1 className="text-2xl font-bold text-white tracking-wider">PRISM</h1>
          <p className="text-sm text-gray-400 mt-1">Claims Intelligence Platform</p>
        </div>

        <div className="bg-[#0F1D32] border border-[#1e3a5f] rounded-xl p-6 sm:p-8 shadow-2xl">
          {state === 'loading' && (
            <div className="text-center py-8">
              <LoadingSpinner size="lg" text="Validating your invite..." />
            </div>
          )}

          {state === 'valid' && inviteData && (
            <>
              <div className="text-center mb-6">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10">
                  <CheckCircle className="h-6 w-6 text-blue-400" />
                </div>
                <h2 className="text-xl font-bold text-white">You've been invited to beta test Prism</h2>
              </div>

              <div className="bg-[#0A1628] rounded-lg p-4 mb-5 border-l-3 border-blue-500">
                <p className="text-sm font-semibold text-blue-400 mb-2">Your access includes:</p>
                <ul className="space-y-1.5">
                  {(inviteData.modules || []).map((m) => (
                    <li key={m} className="text-sm text-gray-300 flex items-center gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      {MODULE_LABELS[m] || m}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-xs text-gray-400 mb-5">
                Beta period: Now through <strong className="text-white">{expiresFormatted}</strong>
              </p>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-400 mb-1 block">Email</label>
                  <Input
                    type="email"
                    value={inviteData.email}
                    disabled
                    className="bg-[#0A1628] border-[#1e3a5f] text-gray-300"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-400 mb-1 block">Create Password</label>
                  <Input
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-[#0A1628] border-[#1e3a5f] text-white"
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateAccount()}
                  />
                </div>

                {errorMessage && (
                  <p className="text-sm text-red-400">{errorMessage}</p>
                )}

                <Button
                  onClick={handleCreateAccount}
                  disabled={isSubmitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3"
                >
                  {isSubmitting ? 'Creating Account...' : 'Create My Account'}
                </Button>
              </div>
            </>
          )}

          {state === 'accepted' && (
            <div className="text-center py-8">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
                <CheckCircle className="h-6 w-6 text-green-400" />
              </div>
              <h2 className="text-lg font-bold text-white mb-2">You already have an account</h2>
              <p className="text-sm text-gray-400 mb-4">Sign in to access your beta modules.</p>
              <Button
                onClick={() => navigate('/app')}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Sign In →
              </Button>
            </div>
          )}

          {state === 'expired' && (
            <div className="text-center py-8">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-orange-500/10">
                <Clock className="h-6 w-6 text-orange-400" />
              </div>
              <h2 className="text-lg font-bold text-white mb-2">This invite has expired</h2>
              <p className="text-sm text-gray-400">Contact support for a new invitation.</p>
            </div>
          )}

          {state === 'invalid' && (
            <div className="text-center py-8">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
                <XCircle className="h-6 w-6 text-red-400" />
              </div>
              <h2 className="text-lg font-bold text-white mb-2">Invalid invite link</h2>
              <p className="text-sm text-gray-400">This invite link is invalid or has already been used.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BetaInvite;
