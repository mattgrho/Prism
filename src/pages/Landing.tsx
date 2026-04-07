import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform, useSpring, useInView } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  Menu, X, ArrowRight, ShieldAlert, Eye, DollarSign,
  FileSearch, ClipboardList, MessageSquare, CheckCircle, Star, Waves, Zap, Shield, BarChart3,
} from 'lucide-react';
import { ExtractaIcon, AxiomIcon, KratosIcon, PrometheusIcon, ArcaneUIcon } from '@/components/landing/ModuleIcons';
import prismLogoDark from '@/assets/prism-logo-dark.png';
import { ParticleField } from '@/components/landing/ParticleField';
import { GlowOrb } from '@/components/landing/GlowOrb';
import { PrismTriangle } from '@/components/landing/PrismTriangle';
import { IntroAnimation } from '@/components/landing/IntroAnimation';

/* ───── animation wrappers ───── */
const FadeIn = ({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 40 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-80px' }}
    transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

const SlideIn = ({ children, className = '', direction = 'left', delay = 0 }: { children: React.ReactNode; className?: string; direction?: 'left' | 'right'; delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, x: direction === 'left' ? -60 : 60 }}
    whileInView={{ opacity: 1, x: 0 }}
    viewport={{ once: true, margin: '-80px' }}
    transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

const StaggerChildren = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, margin: '-60px' }}
    variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.15 } } }}
    className={className}
  >
    {children}
  </motion.div>
);

const staggerItem = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: 'easeOut' as const } },
};

/* ───── helpers ───── */
const scrollTo = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

/* ───── animated counter ───── */
const AnimatedCounter = ({ target, suffix = '', prefix = '' }: { target: number; suffix?: string; prefix?: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const step = target / 60;
    const interval = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(interval);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(interval);
  }, [isInView, target]);

  return <span ref={ref}>{prefix}{count.toLocaleString()}{suffix}</span>;
};

/* ───── Typing Effect ───── */
const TypingText = ({ text, className = '' }: { text: string; className?: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    if (!isInView) return;
    let i = 0;
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, i + 1));
      i++;
      if (i >= text.length) clearInterval(interval);
    }, 40);
    return () => clearInterval(interval);
  }, [isInView, text]);

  return (
    <span ref={ref} className={className}>
      {displayed}
      <motion.span
        animate={{ opacity: [1, 0] }}
        transition={{ duration: 0.6, repeat: Infinity }}
        className="inline-block w-[2px] h-[1em] bg-[#F97316] ml-1 align-middle"
      />
    </span>
  );
};

/* ───── Horizontal scroll section ───── */
const HorizontalScroller = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => {
  const targetRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: targetRef, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0.2, 0.8], ['10%', '-30%']);

  return (
    <div ref={targetRef} className={`overflow-hidden ${className}`}>
      <motion.div style={{ x }} className="flex gap-6 w-max">
        {children}
      </motion.div>
    </div>
  );
};

/* ───── Parallax Hero Section ───── */
const HeroSection = ({ nav }: { nav: (path: string) => void }) => {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const bgY = useTransform(heroProgress, [0, 1], ['0%', '30%']);
  const orbY = useTransform(heroProgress, [0, 1], ['0%', '50%']);
  const gridY = useTransform(heroProgress, [0, 1], ['0%', '20%']);
  const contentY = useTransform(heroProgress, [0, 1], [0, -60]);
  const contentOpacity = useTransform(heroProgress, [0, 0.6], [1, 0]);
  const triangleScale = useTransform(heroProgress, [0, 0.5], [1, 0.8]);
  const triangleRotate = useTransform(heroProgress, [0, 1], [0, 15]);
  const fadeY = useTransform(heroProgress, [0, 1], ['0%', '40%']);

  return (
    <section ref={heroRef} id="hero" className="relative min-h-screen flex items-center justify-center text-center px-4 md:px-6 pt-20 pb-16 overflow-hidden">
      <motion.div className="absolute inset-0 bg-gradient-to-br from-[#0A1118] via-[#0F1A2E] to-[#0A1118]" style={{ y: bgY }} />
      <motion.div className="absolute inset-0 z-[1]" style={{ y: gridY }}>
        <ParticleField />
      </motion.div>
      <motion.div className="absolute inset-0 z-[2]" style={{ y: orbY }}>
        <GlowOrb color="rgba(249,115,22,0.12)" size={600} x="20%" y="30%" delay={0} duration={10} />
        <GlowOrb color="rgba(37,99,235,0.08)" size={500} x="80%" y="60%" delay={3} duration={12} />
        <GlowOrb color="rgba(249,115,22,0.06)" size={400} x="60%" y="20%" delay={5} duration={9} />
      </motion.div>
      <motion.div className="absolute inset-0 z-[3]" style={{
        y: gridY,
        backgroundImage: `linear-gradient(rgba(249,115,22,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(249,115,22,0.03) 1px, transparent 1px)`,
        backgroundSize: '60px 60px',
      }} />

      <motion.div className="relative z-10 max-w-4xl mx-auto" style={{ y: contentY, opacity: contentOpacity }}>
        <motion.div className="flex justify-center mb-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} style={{ scale: triangleScale, rotate: triangleRotate }}>
          <PrismTriangle size={140} />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl mb-2 leading-[1.1]">
            <span className="text-white">THE ONLY </span><span className="text-[#F97316]">REAL LENS</span>
          </h1>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl mb-8 leading-[1.1]">
            <span className="text-white/60">FOR ANY RESTORATION PROJECT</span>
          </h1>
        </motion.div>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.6, ease: [0.22, 1, 0.36, 1] }} className="text-base sm:text-lg md:text-xl mb-12 text-white/50 max-w-2xl mx-auto leading-relaxed normal-case font-normal tracking-normal">
          Prism is the only AI claims intelligence platform built for restoration contractors — see what's missing, what's underpaid, and what to fight for.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.9, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button onClick={() => nav('/signup?plan=pro_scopecoach')} className="px-10 py-5 text-base flex items-center gap-2 bg-[#F97316] text-white hover:bg-[#EA580C] hover:shadow-[0_0_40px_rgba(249,115,22,0.3)] transition-all duration-500 group">
            Start Free 7-Day Trial <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Button>
          <Button onClick={() => scrollTo('features')} variant="outline" className="px-10 py-5 text-base border-white/20 text-white/70 hover:border-[#F97316]/50 hover:text-[#F97316] bg-transparent transition-all duration-500">
            See How It Works
          </Button>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 1.2 }} className="mt-16 flex flex-wrap justify-center gap-8 md:gap-16">
          {[
            { value: 14, suffix: 'K+', label: 'Average Recovery Per Claim', prefix: '$' },
            { value: 500, suffix: '+', label: 'Contractors Using Prism', prefix: '' },
            { value: 20, suffix: ' min', label: 'Average Supplement Build', prefix: '<' },
          ].map((s, i) => (
            <div key={i} className="text-center">
              <p className="text-2xl md:text-3xl font-bold text-[#F97316]"><AnimatedCounter target={s.value} suffix={s.suffix} prefix={s.prefix} /></p>
              <p className="text-xs text-white/40 mt-1 normal-case font-normal tracking-normal">{s.label}</p>
            </div>
          ))}
        </motion.div>
      </motion.div>
      <motion.div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0A1118] to-transparent z-20" style={{ y: fadeY }} />
    </section>
  );
};

/* ───── Parallax Section Wrapper with background color transition ───── */
const ParallaxSection = ({ children, className = '', id, bgFrom = '#0A1118', bgTo = '#0A1118', accentGlow }: {
  children: React.ReactNode; className?: string; id?: string;
  bgFrom?: string; bgTo?: string; accentGlow?: string;
}) => {
  const sRef = useRef<HTMLElement>(null);
  const { scrollYProgress: sProgress } = useScroll({ target: sRef, offset: ['start end', 'end start'] });
  const sY = useTransform(sProgress, [0, 1], [80, -40]);
  const sOpacity = useTransform(sProgress, [0, 0.15, 0.85, 1], [0, 1, 1, 0.8]);
  const bgProgress = useTransform(sProgress, [0, 0.5, 1], [0, 1, 1]);

  return (
    <section ref={sRef} id={id} className={`relative overflow-hidden ${className}`}>
      {/* Scroll-triggered background color transition */}
      <motion.div
        className="absolute inset-0 z-0"
        style={{
          background: `linear-gradient(180deg, ${bgFrom} 0%, ${bgTo} 100%)`,
          opacity: bgProgress,
        }}
      />
      {/* Accent glow that fades in on scroll */}
      {accentGlow && (
        <motion.div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at 50% 0%, ${accentGlow} 0%, transparent 60%)`,
            opacity: useTransform(sProgress, [0, 0.3, 0.7, 1], [0, 0.6, 0.6, 0]),
          }}
        />
      )}
      <motion.div className="relative z-[1]" style={{ y: sY, opacity: sOpacity }}>
        {children}
      </motion.div>
    </section>
  );
};

/* ───── page ───── */
const Landing = () => {
  const nav = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const handleIntroComplete = useCallback(() => setIntroComplete(true), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleEmailCapture = async () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from('email_leads').insert([{ email }]);
    setSubmitting(false);
    if (error) {
      toast.error('Something went wrong. Please try again.');
    } else {
      toast.success("You're in. We'll be in touch.");
      setEmail('');
    }
  };

  const { scrollYProgress } = useScroll();
  const progressWidth = useSpring(useTransform(scrollYProgress, [0, 1], ['0%', '100%']), { stiffness: 100, damping: 30 });

  const navItems = [
    { label: 'Features', id: 'features' },
    { label: 'Pricing', id: 'pricing' },
    { label: 'Testimonials', id: 'testimonials' },
  ];

  const modules = [
    { icon: <ExtractaIcon size={32} />, name: 'Extracta', desc: "Upload any insurance estimate. Get an instant AI breakdown of what's missing, what's underpaid, and what to fight for.", color: '#3B82F6' },
    { icon: <AxiomIcon size={32} />, name: 'Axiom', desc: 'Build retail proposals and supplement packages that match carrier expectations and survive adjuster scrutiny.', color: '#F97316' },
    { icon: <KratosIcon size={32} />, name: 'Kratos GPT', desc: "Select your carrier. Simulate exactly how their adjuster will evaluate your claim before you submit.", color: '#10B981' },
    { icon: <PrometheusIcon size={32} />, name: 'Prometheus', desc: 'Submit a job. Prometheus autonomously writes your complete supplement package — line items, quantities, justification language — ready to submit.', color: '#8B5CF6' },
    { icon: <ArcaneUIcon size={32} />, name: 'Arcane University', desc: "Master the hidden knowledge that separates contractors who get paid from those who don't.", color: '#EF4444' },
  ];

  return (
    <div className="min-h-screen bg-[#0A1118] text-white font-body overflow-x-hidden">
      {!introComplete && <IntroAnimation onComplete={handleIntroComplete} />}
      {/* Scroll progress bar */}
      <motion.div className="fixed top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#F97316] via-[#FB923C] to-[#F97316] z-[60] origin-left" style={{ width: progressWidth }} />

      {/* ─── HEADER ─── */}
      <motion.header
        className={`fixed top-0 w-full h-16 flex items-center justify-between px-4 md:px-8 z-50 transition-all duration-500 ${
          scrolled ? 'bg-[#0A1118]/90 backdrop-blur-xl border-b border-[#F97316]/10' : 'bg-transparent'
        }`}
      >
        <a href="#" onClick={e => { e.preventDefault(); scrollTo('hero'); }} className="flex items-center gap-3 no-underline">
          <img src={prismLogoDark} alt="Prism Intelligence" className="h-9 object-contain" />
        </a>
        <nav className="hidden md:flex items-center gap-8">
          {navItems.map(n => (
            <button key={n.id} onClick={() => scrollTo(n.id)} className="text-sm font-medium text-white/60 hover:text-[#F97316] transition-colors bg-transparent border-none cursor-pointer relative group">
              {n.label}
              <span className="absolute -bottom-1 left-0 w-0 h-[1px] bg-[#F97316] group-hover:w-full transition-all duration-300" />
            </button>
          ))}
          <Button onClick={() => nav('/app')} className="px-6 bg-transparent border border-[#F97316]/50 text-[#F97316] hover:bg-[#F97316] hover:text-white transition-all duration-300">
            Login
          </Button>
        </nav>
        <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 text-white" aria-label="Toggle menu">
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </motion.header>

      {/* mobile menu */}
      {menuOpen && (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="fixed inset-0 z-40 bg-[#0A1118]/98 backdrop-blur-xl pt-16 md:hidden">
          <nav className="flex flex-col items-center gap-6 pt-8">
            {navItems.map(n => (
              <button key={n.id} onClick={() => { setMenuOpen(false); scrollTo(n.id); }} className="text-lg text-white/70 hover:text-[#F97316] transition-colors bg-transparent border-none cursor-pointer">
                {n.label}
              </button>
            ))}
            <Button onClick={() => { setMenuOpen(false); nav('/app'); }} className="mt-4 px-8 bg-[#F97316] text-white hover:bg-[#EA580C]">
              Login
            </Button>
          </nav>
        </motion.div>
      )}

      <main>
        {/* ═══════════════════ HERO ═══════════════════ */}
        <HeroSection nav={nav} />

        {/* ═══════════════════ PAIN POINTS ═══════════════════ */}
        <ParallaxSection className="py-24 md:py-32 px-4 md:px-8" bgFrom="#0A1118" bgTo="#0D1520" accentGlow="rgba(249,115,22,0.06)">
          <GlowOrb color="rgba(249,115,22,0.06)" size={500} x="10%" y="50%" delay={2} />
          <div className="max-w-5xl mx-auto relative z-10">
            <FadeIn>
              <p className="text-[#F97316] text-sm font-semibold tracking-[0.2em] uppercase text-center mb-3">THE PROBLEM</p>
              <h2 className="font-display text-3xl md:text-4xl text-center text-white mb-16">SOUND FAMILIAR?</h2>
            </FadeIn>
            <StaggerChildren className="grid md:grid-cols-3 gap-6">
              {[
                { icon: <ShieldAlert className="w-7 h-7" />, title: 'Supplements take time.', desc: 'Getting them right the first time takes intelligence. Prism tells you exactly what to fix before you submit.' },
                { icon: <Eye className="w-7 h-7" />, title: 'Every carrier has a process.', desc: 'Most contractors never learn it. Prism gives you the knowledge that usually only comes from years of hard lessons.' },
                { icon: <DollarSign className="w-7 h-7" />, title: 'The difference is documentation.', desc: 'Between a good scope and a great one is the right evidence, the right format, and the right language. Prism builds that for you.' },
              ].map((c, i) => (
                <motion.div
                  key={i}
                  variants={staggerItem}
                  whileHover={{ y: -8, borderColor: 'rgba(249,115,22,0.4)' }}
                  className="rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-8 transition-all duration-500 group"
                >
                  <motion.div
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.5 }}
                    className="w-14 h-14 rounded-xl bg-[#F97316]/10 flex items-center justify-center mb-5 text-[#F97316] group-hover:bg-[#F97316]/20 group-hover:shadow-[0_0_20px_rgba(249,115,22,0.2)] transition-all duration-500"
                  >
                    {c.icon}
                  </motion.div>
                  <h4 className="text-lg font-bold text-white mb-3 normal-case tracking-normal">{c.title}</h4>
                  <p className="text-sm text-white/50 leading-relaxed normal-case font-normal tracking-normal">{c.desc}</p>
                </motion.div>
              ))}
            </StaggerChildren>
          </div>
        </ParallaxSection>

        {/* ═══════════════════ FEATURES / MODULES ═══════════════════ */}
        <ParallaxSection id="features" className="py-24 md:py-32 px-4 md:px-8" bgFrom="#0D1520" bgTo="#111B2A" accentGlow="rgba(37,99,235,0.05)">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 50% 50%, rgba(249,115,22,0.04) 0%, transparent 50%)`,
          }} />
          <GlowOrb color="rgba(37,99,235,0.06)" size={600} x="85%" y="30%" delay={1} duration={11} />
          <div className="max-w-6xl mx-auto relative z-10">
            <FadeIn>
              <p className="text-[#F97316] text-sm font-semibold tracking-[0.2em] uppercase text-center mb-3">THE PLATFORM</p>
              <h2 className="font-display text-3xl md:text-4xl text-center text-white mb-4">FIVE TOOLS. ONE PLATFORM.</h2>
              <h2 className="font-display text-3xl md:text-4xl text-center text-[#F97316] mb-6">TOTAL CLARITY.</h2>
              <p className="text-center text-white/40 mb-16 max-w-xl mx-auto normal-case font-normal tracking-normal">
                Decode any estimate with Extracta. Build airtight proposals with Axiom. Simulate any adjuster with Kratos GPT. Recover every dollar with Prometheus.
              </p>
            </FadeIn>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {modules.map((f, i) => (
                <FadeIn key={i} delay={i * 0.1}>
                  <motion.div
                    whileHover={{ y: -8, boxShadow: `0 0 40px ${f.color}15`, borderColor: `${f.color}40` }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className={`rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-8 flex flex-col h-full group cursor-default ${i === 4 ? 'lg:col-start-2' : ''}`}
                  >
                    <motion.div
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
                      className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 transition-all duration-500"
                      style={{ background: `${f.color}15`, color: f.color }}
                    >
                      {f.icon}
                    </motion.div>
                    <h3 className="text-xl font-bold text-white mb-3">{f.name}</h3>
                    <p className="text-sm text-white/45 leading-relaxed normal-case font-normal tracking-normal">{f.desc}</p>
                  </motion.div>
                </FadeIn>
              ))}
            </div>
          </div>
        </ParallaxSection>

        {/* ═══════════════════ HOW IT WORKS ═══════════════════ */}
        <ParallaxSection className="py-24 md:py-32 px-4 md:px-8" bgFrom="#111B2A" bgTo="#0E1620" accentGlow="rgba(249,115,22,0.04)">
          <div className="max-w-5xl mx-auto relative z-10">
            <FadeIn>
              <p className="text-[#F97316] text-sm font-semibold tracking-[0.2em] uppercase text-center mb-3">THE PROCESS</p>
              <h2 className="font-display text-3xl md:text-4xl text-center text-white mb-16">HOW PRISM WORKS</h2>
            </FadeIn>
            <div className="space-y-0 relative">
              <div className="absolute left-8 md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[#F97316]/30 to-transparent hidden md:block" />
              {[
                { step: '01', title: 'Upload Your Estimate', desc: 'Drop any Xactimate or insurance estimate PDF. Extracta instantly decodes every line item, trade, and pricing detail.', icon: <FileSearch className="w-6 h-6" /> },
                { step: '02', title: 'See What\'s Missing', desc: 'Prism highlights underpaid items, missing line items, and carrier-specific patterns that cost you money.', icon: <Eye className="w-6 h-6" /> },
                { step: '03', title: 'Build Your Supplement', desc: 'Axiom and Prometheus generate carrier-ready supplement packages with justification language — in minutes, not hours.', icon: <ClipboardList className="w-6 h-6" /> },
                { step: '04', title: 'Get Paid What You\'re Owed', desc: 'Submit with confidence. Prism-built supplements are backed by data, formatted for approval, and built to win.', icon: <DollarSign className="w-6 h-6" /> },
              ].map((s, i) => (
                <div key={i} className={`flex items-center gap-8 md:gap-16 mb-16 last:mb-0 ${i % 2 === 1 ? 'md:flex-row-reverse' : ''}`}>
                  <SlideIn direction={i % 2 === 0 ? 'left' : 'right'} delay={0.1} className="flex-1">
                    <div className={`${i % 2 === 1 ? 'md:text-right' : ''}`}>
                      <span className="text-[#F97316] text-sm font-mono font-bold tracking-wider">{s.step}</span>
                      <h3 className="text-xl md:text-2xl font-bold text-white mt-2 mb-3">{s.title}</h3>
                      <p className="text-sm md:text-base text-white/45 leading-relaxed max-w-md normal-case font-normal tracking-normal">{s.desc}</p>
                    </div>
                  </SlideIn>
                  <FadeIn delay={0.2} className="hidden md:flex">
                    <motion.div
                      whileHover={{ scale: 1.1, boxShadow: '0 0 30px rgba(249,115,22,0.3)' }}
                      className="w-16 h-16 rounded-full bg-[#F97316]/10 border border-[#F97316]/30 flex items-center justify-center text-[#F97316]"
                    >
                      {s.icon}
                    </motion.div>
                  </FadeIn>
                  <div className="flex-1 hidden md:block" />
                </div>
              ))}
            </div>
          </div>
        </ParallaxSection>

        {/* ═══════════════════ SCROLLING STATS MARQUEE ═══════════════════ */}
        <section className="py-16 relative overflow-hidden border-y border-white/5">
          <HorizontalScroller>
            {[
              { icon: <Zap />, label: 'AI-Powered Parsing' },
              { icon: <Shield />, label: '10 Carrier Profiles' },
              { icon: <BarChart3 />, label: 'Real-Time Analytics' },
              { icon: <FileSearch />, label: 'Xactimate Decoding' },
              { icon: <MessageSquare />, label: 'Adjuster Simulation' },
              { icon: <Waves />, label: 'Autonomous Supplements' },
              { icon: <Star />, label: 'Training & Education' },
              { icon: <CheckCircle />, label: 'PDF Export' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 px-6 py-3 rounded-full border border-white/10 bg-white/[0.02] whitespace-nowrap">
                <span className="text-[#F97316]">{item.icon}</span>
                <span className="text-sm text-white/60 font-medium">{item.label}</span>
              </div>
            ))}
          </HorizontalScroller>
        </section>

        {/* ═══════════════════ PRICING ═══════════════════ */}
        <ParallaxSection id="pricing" className="py-24 md:py-32 px-4 md:px-8" bgFrom="#0E1620" bgTo="#0C1828" accentGlow="rgba(249,115,22,0.05)">
          <GlowOrb color="rgba(249,115,22,0.05)" size={700} x="50%" y="50%" delay={0} duration={15} />
          <div className="max-w-5xl mx-auto relative z-10">
            <FadeIn>
              <p className="text-[#F97316] text-sm font-semibold tracking-[0.2em] uppercase text-center mb-3">PRICING</p>
              <h2 className="font-display text-3xl md:text-4xl text-center text-white mb-4">SIMPLE PRICING. NO CONTRACTS.</h2>
              <p className="text-center text-white/40 mb-16 max-w-lg mx-auto normal-case font-normal tracking-normal">Pick the plan that fits your operation. Cancel anytime.</p>
            </FadeIn>
            <StaggerChildren className="grid md:grid-cols-3 gap-6">
              {/* Free */}
              <motion.div variants={staggerItem} whileHover={{ y: -6 }} className="rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-8 flex flex-col transition-all duration-500 hover:border-white/20">
                <h3 className="text-lg font-bold text-white mb-1">Free</h3>
                <p className="text-4xl font-bold text-white mb-1">$0<span className="text-sm font-normal text-white/40">/mo</span></p>
                <p className="text-sm text-white/40 mb-6 normal-case font-normal tracking-normal">Extracta only, limited parses</p>
                <ul className="space-y-3 mb-8 flex-1">
                  {['Extracta estimate parsing', 'Limited monthly parses', 'PDF export'].map(t => (
                    <li key={t} className="flex items-start gap-2 text-sm text-white/50 normal-case font-normal tracking-normal">
                      <CheckCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" /> {t}
                    </li>
                  ))}
                </ul>
                <Button onClick={() => nav('/app')} variant="outline" className="w-full border-white/20 text-white/60 hover:border-[#F97316]/50 hover:text-[#F97316] bg-transparent transition-all duration-300">
                  Get Started Free
                </Button>
              </motion.div>

              {/* Pro */}
              <motion.div variants={staggerItem} whileHover={{ y: -6 }} className="rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-8 flex flex-col transition-all duration-500 hover:border-white/20">
                <h3 className="text-lg font-bold text-white mb-1">Prism Pro</h3>
                <p className="text-4xl font-bold text-white mb-1">$69<span className="text-sm font-normal text-white/40">/mo</span></p>
                <p className="text-sm text-white/40 mb-6 normal-case font-normal tracking-normal">Extracta + Axiom, unlimited • 7-day free trial</p>
                <ul className="space-y-3 mb-8 flex-1">
                  {['Unlimited Extracta parsing', 'Axiom proposal builder', 'Multi-trade support', 'Branded PDF exports'].map(t => (
                    <li key={t} className="flex items-start gap-2 text-sm text-white/50 normal-case font-normal tracking-normal">
                      <CheckCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" /> {t}
                    </li>
                  ))}
                </ul>
                <Button onClick={() => nav('/signup?plan=pro')} className="w-full bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/30 hover:bg-[#F97316] hover:text-white transition-all duration-300">
                  Start Free Trial
                </Button>
              </motion.div>

              {/* Pro + Kratos */}
              <motion.div
                variants={staggerItem}
                whileHover={{ y: -6 }}
                className="rounded-2xl border-2 border-[#F97316]/50 bg-[#F97316]/[0.03] backdrop-blur-sm p-8 flex flex-col relative overflow-hidden transition-all duration-500 hover:border-[#F97316] hover:shadow-[0_0_60px_rgba(249,115,22,0.15)]"
              >
                <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-[#F97316]/10 blur-3xl" />
                <span className="absolute -top-px left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-b-lg bg-[#F97316] text-white text-xs font-bold uppercase tracking-wider">
                  Most Popular
                </span>
                <h3 className="text-lg font-bold text-white mb-1 mt-2">Pro + Kratos GPT</h3>
                <p className="text-4xl font-bold text-white mb-1">$119<span className="text-sm font-normal text-white/40">/mo</span></p>
                <p className="text-sm text-white/40 mb-6 normal-case font-normal tracking-normal">Everything: Extracta, Axiom, Kratos GPT, Prometheus • 7-day free trial</p>
                <ul className="space-y-3 mb-8 flex-1">
                  {['Everything — all modules included', 'All 10 carrier profiles', 'Real-time UPPA & SIU alerts', 'Priority support'].map(t => (
                    <li key={t} className="flex items-start gap-2 text-sm text-white/50 normal-case font-normal tracking-normal">
                      <CheckCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" /> {t}
                    </li>
                  ))}
                </ul>
                <Button onClick={() => nav('/signup?plan=pro_scopecoach')} className="w-full bg-[#F97316] text-white hover:bg-[#EA580C] hover:shadow-[0_0_30px_rgba(249,115,22,0.3)] transition-all duration-300">
                  Start Free Trial
                </Button>
              </motion.div>
            </StaggerChildren>
          </div>
        </ParallaxSection>

        {/* ═══════════════════ WAITLIST ═══════════════════ */}
        <ParallaxSection className="py-24 md:py-32 px-4 md:px-8" bgFrom="#0C1828" bgTo="#101A28" accentGlow="rgba(37,99,235,0.06)">
          <GlowOrb color="rgba(37,99,235,0.08)" size={500} x="30%" y="50%" delay={1} />
          <GlowOrb color="rgba(249,115,22,0.06)" size={400} x="70%" y="30%" delay={4} />
          <FadeIn className="max-w-xl mx-auto text-center relative z-10">
            <p className="text-[#F97316] text-sm font-semibold tracking-[0.2em] uppercase mb-3">EARLY ACCESS</p>
            <h2 className="font-display text-3xl md:text-4xl text-white mb-4">JOIN THE WAITLIST</h2>
            <p className="text-white/40 mb-8 normal-case font-normal tracking-normal">
              Join 500+ restoration contractors already using Prism to close faster and supplement smarter.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="flex-1 bg-white/[0.05] border-white/10 text-white placeholder:text-white/30 focus-visible:border-[#F97316] focus-visible:ring-[#F97316]/20"
              />
              <Button
                onClick={handleEmailCapture}
                disabled={submitting}
                className="px-6 bg-[#F97316] text-white hover:bg-[#EA580C] hover:shadow-[0_0_30px_rgba(249,115,22,0.3)] whitespace-nowrap transition-all duration-300"
              >
                {submitting ? 'Sending…' : 'Get Early Access'}
              </Button>
            </div>
            <p className="text-xs text-white/25 mt-4 normal-case font-normal tracking-normal">No spam. No pressure. Cancel anytime.</p>
          </FadeIn>
        </ParallaxSection>

        {/* ═══════════════════ RESOURCES / BROCHURES ═══════════════════ */}
        <ParallaxSection id="resources" className="py-24 md:py-32 px-4 md:px-8" bgFrom="#101A28" bgTo="#0E1A28" accentGlow="rgba(59,130,246,0.05)">
          <GlowOrb color="rgba(59,130,246,0.06)" size={400} x="20%" y="40%" delay={2} />
          <div className="max-w-5xl mx-auto relative z-10">
            <FadeIn>
              <p className="text-[#F97316] text-sm font-semibold tracking-[0.2em] uppercase text-center mb-3">RESOURCES</p>
              <h2 className="font-display text-3xl md:text-4xl text-center text-white mb-4">DOWNLOAD OUR BROCHURES</h2>
              <p className="text-center text-white/40 mb-12 max-w-lg mx-auto normal-case font-normal tracking-normal">
                Explore detailed guides for every module and our pricing plans.
              </p>
            </FadeIn>
            <StaggerChildren className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { name: 'Platform Guide', file: 'Prism_Intelligence_Platform_Guide.pdf', color: '#F97316', icon: <FileSearch className="w-5 h-5" /> },
                { name: 'Extracta', file: 'Prism_Module_01_Extracta.pdf', color: '#3B82F6', icon: <Eye className="w-5 h-5" /> },
                { name: 'Axiom', file: 'Prism_Module_02_Axiom.pdf', color: '#F97316', icon: <ClipboardList className="w-5 h-5" /> },
                { name: 'Kratos GPT', file: 'Prism_Module_03_Kratos_GPT.pdf', color: '#10B981', icon: <MessageSquare className="w-5 h-5" /> },
                { name: 'Prometheus', file: 'Prism_Module_04_Prometheus.pdf', color: '#8B5CF6', icon: <Waves className="w-5 h-5" /> },
                { name: 'Arcane University', file: 'Prism_Module_05_Arcane_University.pdf', color: '#EF4444', icon: <Star className="w-5 h-5" /> },
                { name: 'Pro Plan', file: 'Prism_Pricing_Plan_01_Pro.pdf', color: '#F97316', icon: <DollarSign className="w-5 h-5" /> },
                { name: 'Pro+ Plan', file: 'Prism_Pricing_Plan_02_Pro_Plus.pdf', color: '#F97316', icon: <DollarSign className="w-5 h-5" /> },
              ].map((doc, i) => (
                <motion.a
                  key={i}
                  variants={staggerItem}
                  href={`https://kwljhgjqggvnltabjaaq.supabase.co/storage/v1/object/public/platform-documents/${doc.file}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    supabase.from('brochure_downloads').insert({
                      document_name: doc.name,
                      file_name: doc.file,
                      referrer: 'landing',
                    }).then(() => {});
                  }}
                  className="group rounded-xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-5 flex flex-col items-center text-center gap-3 transition-all duration-500 hover:border-white/25 hover:bg-white/[0.04] no-underline"
                  whileHover={{ y: -4, scale: 1.02 }}
                >
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300" style={{ backgroundColor: `${doc.color}15`, color: doc.color }}>
                    {doc.icon}
                  </div>
                  <span className="text-xs font-semibold text-white/70 group-hover:text-white transition-colors">{doc.name}</span>
                  <span className="text-[10px] text-white/30 uppercase tracking-wider">PDF ↓</span>
                </motion.a>
              ))}
            </StaggerChildren>
          </div>
        </ParallaxSection>

        {/* ═══════════════════ TESTIMONIALS ═══════════════════ */}
        <ParallaxSection id="testimonials" className="py-24 md:py-32 px-4 md:px-8" bgFrom="#0E1A28" bgTo="#0A1118" accentGlow="rgba(249,115,22,0.04)">
          <div className="max-w-5xl mx-auto relative z-10">
            <FadeIn>
              <p className="text-[#F97316] text-sm font-semibold tracking-[0.2em] uppercase text-center mb-3">TESTIMONIALS</p>
              <h2 className="font-display text-3xl md:text-4xl text-center text-white mb-16">WHAT CONTRACTORS ARE SAYING</h2>
            </FadeIn>
            <StaggerChildren className="grid md:grid-cols-3 gap-6">
              {[
                { quote: "Prism told me exactly what State Farm was going to push back on — I had every document ready before the call even started. We picked up an extra $14K on that claim alone.", name: 'Jason M.', co: 'Peak Restoration Group' },
                { quote: "Building supplements used to eat up half my day. Axiom gets me a clean, professional package in under 20 minutes. Our approval rate jumped noticeably in the first month.", name: 'Amanda R.', co: 'Vertex Contracting' },
                { quote: "I ran a completed estimate through Extracta just to test it — it flagged $8,200 in line items we completely missed. Paid for itself before lunch.", name: 'Derek T.', co: 'Ironclad Roofing & Exteriors' },
              ].map((t, i) => (
                <motion.div
                  key={i}
                  variants={staggerItem}
                  whileHover={{ y: -6, borderColor: 'rgba(249,115,22,0.3)' }}
                  className="rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-8 flex flex-col transition-all duration-500"
                >
                  <div className="flex gap-1 mb-5">
                    {[...Array(5)].map((_, j) => (
                      <motion.div key={j} initial={{ opacity: 0, scale: 0 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.3 + j * 0.1, type: 'spring', stiffness: 300 }}>
                        <Star className="w-4 h-4 fill-[#F97316] text-[#F97316]" />
                      </motion.div>
                    ))}
                  </div>
                  <p className="text-sm text-white/55 leading-relaxed mb-6 flex-1 italic normal-case font-normal tracking-normal">"{t.quote}"</p>
                  <div>
                    <p className="text-sm font-bold text-white normal-case tracking-normal">{t.name}</p>
                    <p className="text-xs text-white/35 normal-case font-normal tracking-normal">{t.co}</p>
                  </div>
                </motion.div>
              ))}
            </StaggerChildren>
          </div>
        </ParallaxSection>

        {/* ═══════════════════ FINAL CTA ═══════════════════ */}
        <section className="py-24 md:py-32 px-4 md:px-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[#F97316]/10 via-transparent to-[#2563EB]/5" />
          <ParticleField className="z-[1] opacity-30" />
          <GlowOrb color="rgba(249,115,22,0.15)" size={500} x="50%" y="50%" />

          <FadeIn className="max-w-3xl mx-auto text-center relative z-10">
            <PrismTriangle size={80} className="mx-auto mb-8" />
            <h2 className="font-display text-3xl md:text-5xl text-white mb-6">
              READY TO STOP LEAVING<br />
              <span className="text-[#F97316]">MONEY ON THE TABLE?</span>
            </h2>
            <p className="text-white/45 mb-10 text-lg max-w-xl mx-auto normal-case font-normal tracking-normal">
              Join contractors across the country who use Prism to decode carrier tactics and get paid what they're owed.
            </p>
            <Button
              onClick={() => nav('/signup?plan=pro_scopecoach')}
              className="px-12 py-5 text-base flex items-center gap-2 mx-auto bg-[#F97316] text-white hover:bg-[#EA580C] hover:shadow-[0_0_50px_rgba(249,115,22,0.4)] transition-all duration-500 group"
            >
              Start Your Free Trial
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </FadeIn>
        </section>
      </main>

      {/* ─── FOOTER ─── */}
      <footer className="py-12 px-4 md:px-8 bg-[#060D14] border-t border-white/5">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <img src={prismLogoDark} alt="Prism Intelligence" className="h-8 object-contain" />
              <div>
                <span className="text-xs text-white/30 normal-case font-normal tracking-normal block mt-1">The only real lens for any restoration project.</span>
              </div>
            </div>
            <nav className="flex items-center gap-6 flex-wrap justify-center">
              {[
                { label: 'Home', action: () => scrollTo('hero') },
                { label: 'Features', action: () => scrollTo('features') },
                { label: 'Pricing', action: () => scrollTo('pricing') },
                { label: 'Terms', action: () => nav('/terms') },
                { label: 'Contact', action: () => window.location.href = 'mailto:support@prismintelligence.com' },
                { label: 'Login', action: () => nav('/app') },
              ].map(l => (
                <button key={l.label} onClick={l.action} className="text-sm text-white/30 hover:text-[#F97316] transition-colors bg-transparent border-none cursor-pointer normal-case font-normal tracking-normal">
                  {l.label}
                </button>
              ))}
            </nav>
          </div>
          <p className="text-center text-white/20 text-xs mt-8 normal-case font-normal tracking-normal">
            © 2026 Prism Intelligence LLC. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
