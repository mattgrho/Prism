import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Mail, CheckCircle, KeyRound } from 'lucide-react';
import prismLogo from '@/assets/prism-logo-dark.png';


interface AuthScreenProps {
  onAuthSuccess: () => void;
}

export const AuthScreen = ({
  onAuthSuccess
}: AuthScreenProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [isPasswordResetMode, setIsPasswordResetMode] = useState(false);
  const {
    signIn,
    signUp,
    resetPassword,
    updatePassword,
    notifyAdminsOfUserActivity
  } = useAuth();

  useEffect(() => {
    const handlePasswordRecovery = async () => {
      const hash = window.location.hash;
      if (hash && hash.includes('type=recovery')) {
        setIsPasswordResetMode(true);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };
    handlePasswordRecovery();
  }, []);

  const handleAuth = async () => {
    if (!email || !password) {
      setMessage('Please enter both email and password');
      setIsError(true);
      return;
    }
    
    if (!isLogin) {
      if (password.length < 6) {
        setMessage('Password must be at least 6 characters.');
        setIsError(true);
        return;
      }
      if (password !== confirmPassword) {
        setMessage('Passwords do not match.');
        setIsError(true);
        return;
      }
    }
    setIsLoading(true);
    setMessage('');
    try {
      if (isLogin) {
        const { error } = await signIn(email, password, rememberMe);
        if (error) {
          setMessage(error.message);
          setIsError(true);
        } else {
          toast.success('Signed in successfully!');
          onAuthSuccess();
        }
      } else {
        const adminBypassEmails = ['mattg@linearroofing.com', 'matt@estigrab.com', 'mattg@estigrab.com'];

        const { data: inviteExists } = await supabase.rpc('check_invite_exists', {
          check_email: email.trim()
        });
        const isAdminBypass = adminBypassEmails.includes(email.toLowerCase());
        if (!inviteExists && !isAdminBypass) {
          setMessage('Your email has not been invited. Please contact an administrator.');
          setIsError(true);
          setIsLoading(false);
          return;
        }
        const { error } = await signUp(email, password);
        if (error) {
          if (error.message.includes('already registered')) {
            setMessage('This email is already registered. Please sign in instead.');
          } else {
            setMessage(error.message);
          }
          setIsError(true);
        } else {
          setShowEmailVerification(true);
          setMessage('');
          setIsError(false);

          if (inviteExists) {
            const { data: invite } = await supabase.from('pending_invites').select('*').ilike('email', email.trim()).maybeSingle();
            if (invite) {
              await supabase.from('pending_invites').update({
                status: 'accepted'
              }).ilike('email', email.trim());
              const userName = invite.first_name && invite.last_name ? `${invite.first_name} ${invite.last_name}`.trim() : invite.first_name || undefined;
              await notifyAdminsOfUserActivity('signup', email, userName, invite.company || undefined);
            }
          } else if (isAdminBypass) {
            await notifyAdminsOfUserActivity('signup', email);
          }
        }
      }
    } catch (error: any) {
      setMessage(error.message || 'An error occurred');
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email) {
      setMessage('Please enter your email to reset the password.');
      setIsError(true);
      return;
    }
    setIsLoading(true);
    setMessage('');
    try {
      const { error } = await resetPassword(email);
      if (error) {
        setMessage(error.message);
        setIsError(true);
      } else {
        setMessage('Password reset link sent to your email!');
        setIsError(false);
      }
    } catch (error: any) {
      setMessage(error.message || 'Failed to send reset email');
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!password) {
      setMessage('Please enter a new password.');
      setIsError(true);
      return;
    }
    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      setIsError(true);
      return;
    }
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
      setIsError(true);
      return;
    }
    setIsLoading(true);
    setMessage('');
    try {
      const { error } = await updatePassword(password);
      if (error) {
        setMessage(error.message);
        setIsError(true);
      } else {
        toast.success('Password updated successfully!');
        setIsPasswordResetMode(false);
        setPassword('');
        setConfirmPassword('');
        onAuthSuccess();
      }
    } catch (error: any) {
      setMessage(error.message || 'Failed to update password');
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (isPasswordResetMode) {
        handleUpdatePassword();
      } else {
        handleAuth();
      }
    }
  };

  return (
    <div className="dark min-h-screen flex items-center justify-center p-4 sm:p-6" style={{ background: 'linear-gradient(135deg, #0A1118 0%, #0F1A2E 50%, #0A1118 100%)' }}>
      <div className="relative w-full max-w-md p-6 sm:p-8 rounded-2xl animate-fade-in border border-white/10 shadow-2xl" style={{ background: 'rgba(15, 26, 46, 0.8)', backdropFilter: 'blur(20px)' }}>
        {/* Brand name */}
        <div className="flex items-center justify-center gap-3 mb-2">
          <img src={prismLogo} alt="Prism" className="w-12 h-12 object-contain" />
          <h1 className="font-display text-2xl font-bold text-white">
            Prism
          </h1>
        </div>
        <p className="text-center text-sm text-white/50 mb-6 normal-case font-normal tracking-normal">
          Claims Intelligence Platform
        </p>

        {showEmailVerification ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto bg-[#F97316]/10 rounded-full flex items-center justify-center border border-[#F97316]/30">
              <Mail className="w-8 h-8 text-[#F97316]" />
            </div>
            <h2 className="text-xl font-display font-bold text-white">Check Your Email</h2>
            <div className="bg-[#F97316]/5 border border-[#F97316]/20 rounded-lg p-4 space-y-3">
              <div className="flex items-start gap-3 text-left">
                <CheckCircle className="w-5 h-5 text-[#F97316] flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-white">Account created successfully!</p>
                  <p className="text-sm text-white/50 mt-1">
                    We've sent a verification email to <span className="font-medium text-white">{email}</span>
                  </p>
                </div>
              </div>
            </div>
            <p className="text-sm text-white/50">
              Click the link in your email to verify your account, then come back here to sign in.
            </p>
            <div className="pt-4 space-y-3">
              <Button 
                onClick={() => {
                  setShowEmailVerification(false);
                  setIsLogin(true);
                }} 
                className="w-full text-white"
                style={{ background: '#F97316' }}
              >
                Back to Sign In
              </Button>
              <p className="text-xs text-white/40">
                Didn't receive the email? Check your spam folder or contact your administrator.
              </p>
            </div>
          </div>
        ) : isPasswordResetMode ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto bg-[#F97316]/10 rounded-full flex items-center justify-center border border-[#F97316]/30">
              <KeyRound className="w-8 h-8 text-[#F97316]" />
            </div>
            <h2 className="text-xl font-display font-bold text-white">Set New Password</h2>
            <p className="text-sm text-white/50">
              Enter your new password below.
            </p>

            {message && (
              <div className={`p-3 text-sm rounded-lg font-medium ${isError ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/20'}`}>
                {message}
              </div>
            )}

            <div className="space-y-4 text-left">
              <Input 
                type="password" 
                placeholder="New Password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                onKeyPress={handleKeyPress}
                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#F97316] focus:ring-[#F97316]/20"
              />
              <Input 
                type="password" 
                placeholder="Confirm New Password" 
                value={confirmPassword} 
                onChange={e => setConfirmPassword(e.target.value)} 
                onKeyPress={handleKeyPress}
                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#F97316] focus:ring-[#F97316]/20"
              />
              <Button 
                onClick={handleUpdatePassword} 
                disabled={isLoading || !password || !confirmPassword} 
                className="w-full py-3 text-white"
                style={{ background: '#F97316' }}
              >
                {isLoading ? 'Updating...' : 'Update Password'}
              </Button>
              <button 
                onClick={() => {
                  setIsPasswordResetMode(false);
                  setPassword('');
                  setConfirmPassword('');
                  setMessage('');
                }} 
                className="w-full text-sm text-white/50 hover:text-[#F97316] transition duration-150"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="mb-6 text-white text-center text-xl font-display font-semibold">
              {isLogin ? 'Sign In' : 'Create Account'}
            </h2>

            {message && (
              <div className={`mb-4 p-3 text-sm rounded-lg font-medium ${isError ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/20'}`}>
                {message}
              </div>
            )}

            <div className="space-y-4">
              <Input 
                type="email" 
                placeholder="Email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                onKeyPress={handleKeyPress}
                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#F97316] focus:ring-[#F97316]/20"
              />
              
              <Input 
                type="password" 
                placeholder="Password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                onKeyPress={handleKeyPress}
                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#F97316] focus:ring-[#F97316]/20"
              />

              {!isLogin && (
                <Input 
                  type="password" 
                  placeholder="Confirm Password" 
                  value={confirmPassword} 
                  onChange={e => setConfirmPassword(e.target.value)} 
                  onKeyPress={handleKeyPress}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#F97316] focus:ring-[#F97316]/20"
                />
              )}

              {isLogin && (
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="remember-me" 
                    checked={rememberMe} 
                    onCheckedChange={checked => setRememberMe(checked === true)} 
                    className="border-white/20 data-[state=checked]:bg-[#F97316] data-[state=checked]:border-[#F97316]"
                  />
                  <label htmlFor="remember-me" className="text-sm text-white/50 cursor-pointer select-none">
                    Remember me
                  </label>
                </div>
              )}

              <Button 
                onClick={handleAuth} 
                disabled={isLoading || !email || !password || (!isLogin && !confirmPassword)} 
                className="w-full py-3 font-semibold shadow-md hover:shadow-lg transition-all text-white"
                style={{ background: '#F97316' }}
              >
                {isLoading ? 'Processing...' : isLogin ? 'Sign In' : 'Sign Up'}
              </Button>

              <button 
                onClick={() => {
                  setIsLogin(!isLogin);
                  setMessage('');
                  setConfirmPassword('');
                }} 
                className="w-full text-sm text-white/50 hover:text-[#F97316] transition duration-150"
              >
                {isLogin ? 'Need an account? Sign up here.' : 'Already have an account? Sign In.'}
              </button>

              {isLogin && (
                <button 
                  onClick={handlePasswordReset} 
                  className="w-full text-sm text-[#F97316] hover:text-[#F97316]/80 transition duration-150 font-medium" 
                  disabled={isLoading}
                >
                  Forgot Password?
                </button>
              )}
            </div>

          </>
        )}
      </div>
    </div>
  );
};