import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Mail, CheckCircle, ArrowRight, Shield, Zap, Check } from 'lucide-react';
import prismLogo from '@/assets/prism-logo-dark.png';
import { PrismTriangle } from '@/components/landing/PrismTriangle';

type PlanTier = 'pro' | 'pro_scopecoach';

const PLANS: { id: PlanTier; name: string; price: string; priceId: string; features: string[] }[] = [
  {
    id: 'pro',
    name: 'Prism Pro',
    price: '$69/mo',
    priceId: 'price_1T9eMSIe3SpJv6Y0dvEwhO2Q',
    features: ['Unlimited Extracta parsing', 'Axiom proposal builder', 'Multi-trade support', 'Branded PDF exports'],
  },
  {
    id: 'pro_scopecoach',
    name: 'Pro + Kratos GPT',
    price: '$119/mo',
    priceId: 'price_1T9eMvIe3SpJv6Y0WeO7DOe4',
    features: ['Everything in Prism Pro', 'Kratos GPT — all 10 carriers', 'Prometheus AI supplements', 'Real-time UPPA & SIU alerts'],
  },
];

const Signup = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const preselectedPlan = (searchParams.get('plan') as PlanTier) || 'pro_scopecoach';

  const [selectedPlan, setSelectedPlan] = useState<PlanTier>(
    PLANS.some(p => p.id === preselectedPlan) ? preselectedPlan : 'pro_scopecoach'
  );
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showEmailVerification, setShowEmailVerification] = useState(false);

  const { signUp, notifyAdminsOfUserActivity } = useAuth();

  // If user is already logged in, redirect to app with plan param for checkout
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate(`/app?plan=${selectedPlan}`, { replace: true });
      }
    };
    checkSession();
  }, []);

  const handleSignup = async () => {
    if (!email || !password) {
      setMessage('Please enter both email and password.');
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
      // Check invite (same logic as AuthScreen)
      const adminBypassEmails = ['mattg@linearroofing.com', 'matt@estigrab.com', 'mattg@estigrab.com'];
      const { data: inviteExists } = await supabase.rpc('check_invite_exists', {
        check_email: email.trim(),
      });
      const isAdminBypass = adminBypassEmails.includes(email.toLowerCase());

      if (!inviteExists && !isAdminBypass) {
        setMessage('Your email has not been invited. Please contact an administrator.');
        setIsError(true);
        setIsLoading(false);
        return;
      }

      const { error } = await signUp(email, password, {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      });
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
          const { data: invite } = await supabase
            .from('pending_invites')
            .select('*')
            .ilike('email', email.trim())
            .maybeSingle();
          if (invite) {
            await supabase.from('pending_invites').update({ status: 'accepted' }).ilike('email', email.trim());
            const userName =
              invite.first_name && invite.last_name
                ? `${invite.first_name} ${invite.last_name}`.trim()
                : invite.first_name || undefined;
            await notifyAdminsOfUserActivity('signup', email, userName, invite.company || undefined);
          }
        } else if (isAdminBypass) {
          await notifyAdminsOfUserActivity('signup', email);
        }
      }
    } catch (error: any) {
      setMessage(error.message || 'An error occurred');
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSignup();
  };

  const plan = PLANS.find(p => p.id === selectedPlan)!;

  return (
    <div
      className="dark min-h-screen flex flex-col items-center justify-center p-4 sm:p-6"
      style={{ background: 'linear-gradient(135deg, #0A1118 0%, #0F1A2E 50%, #0A1118 100%)' }}
    >
      {/* Back to home */}
      <button
        onClick={() => navigate('/')}
        className="absolute top-6 left-6 text-sm text-white/40 hover:text-[#F97316] transition-colors"
      >
        ← Back to Home
      </button>

      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <img src={prismLogo} alt="Prism" className="w-10 h-10 object-contain" />
            <h1 className="font-display text-2xl font-bold text-white">Start Your Free Trial</h1>
          </div>
          <p className="text-white/50 text-sm max-w-md mx-auto">
            Try Prism free for 7 days. Your card won't be charged until the trial ends.
            Cancel anytime before then.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-start justify-center">
          {/* Plan selection */}
          <div className="w-full lg:w-[380px] space-y-4">
            <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-3">
              1. Choose Your Plan
            </h3>
            {PLANS.map(p => (
              <button
                key={p.id}
                onClick={() => setSelectedPlan(p.id)}
                className={`w-full text-left rounded-xl p-5 border transition-all duration-300 ${
                  selectedPlan === p.id
                    ? 'border-[#F97316] bg-[#F97316]/5 shadow-[0_0_30px_rgba(249,115,22,0.1)]'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-display font-bold text-white text-base">{p.name}</span>
                    {p.id === 'pro_scopecoach' && (
                      <span className="ml-2 text-xs bg-[#F97316]/20 text-[#F97316] px-2 py-0.5 rounded-full font-medium">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <span className="text-lg font-bold text-white">{p.price}</span>
                </div>
                <ul className="space-y-1.5 mt-3">
                  {p.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-sm text-white/50">
                      <Check className="w-3.5 h-3.5 text-[#F97316] flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-white/30 mt-3 flex items-center gap-1.5">
                  <Shield className="w-3 h-3" />
                  7-day free trial · Cancel anytime
                </p>
              </button>
            ))}
          </div>

          {/* Sign-up form */}
          <div
            className="w-full lg:w-[400px] p-6 sm:p-8 rounded-2xl border border-white/10 shadow-2xl"
            style={{ background: 'rgba(15, 26, 46, 0.8)', backdropFilter: 'blur(20px)' }}
          >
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
                      <p className="text-sm font-medium text-white">Account created!</p>
                      <p className="text-sm text-white/50 mt-1">
                        We sent a verification email to <span className="font-medium text-white">{email}</span>
                      </p>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-white/50">
                  Verify your email, then sign in to start your <span className="font-medium text-[#F97316]">{plan.name}</span> trial.
                </p>
                <Button
                  onClick={() => navigate(`/app?plan=${selectedPlan}`)}
                  className="w-full text-white"
                  style={{ background: '#F97316' }}
                >
                  Go to Sign In <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <p className="text-xs text-white/40">
                  Didn't receive the email? Check your spam folder.
                </p>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-5">
                  2. Create Your Account
                </h3>

                {message && (
                  <div
                    className={`mb-4 p-3 text-sm rounded-lg font-medium ${
                      isError
                        ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                        : 'bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/20'
                    }`}
                  >
                    {message}
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex gap-3">
                    <Input
                      type="text"
                      placeholder="First Name"
                      value={firstName}
                      onChange={e => setFirstName(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#F97316] focus:ring-[#F97316]/20"
                    />
                    <Input
                      type="text"
                      placeholder="Last Name"
                      value={lastName}
                      onChange={e => setLastName(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#F97316] focus:ring-[#F97316]/20"
                    />
                  </div>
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
                  <Input
                    type="password"
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#F97316] focus:ring-[#F97316]/20"
                  />

                  <Button
                    onClick={handleSignup}
                    disabled={isLoading || !email || !password || !confirmPassword}
                    className="w-full py-3 font-semibold shadow-md hover:shadow-lg transition-all text-white flex items-center justify-center gap-2"
                    style={{ background: '#F97316' }}
                  >
                    {isLoading ? (
                      'Creating Account...'
                    ) : (
                      <>
                        Start 7-Day Free Trial
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>

                  <p className="text-xs text-white/30 text-center leading-relaxed">
                    After verifying your email and signing in, you'll be taken to secure checkout to enter your payment details.
                    Your card will <strong className="text-white/50">not</strong> be charged for 7 days.
                  </p>

                  <div className="pt-2 border-t border-white/5">
                    <button
                      onClick={() => navigate('/app')}
                      className="w-full text-sm text-white/50 hover:text-[#F97316] transition duration-150"
                    >
                      Already have an account? Sign In
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
