import { useState, useRef } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileText, Upload, Search, Download, Rocket, ChevronRight, ChevronLeft, Receipt, Brain } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface OnboardingWizardProps {
  open: boolean;
  onClose: () => void;
  onDismissPermanently?: () => void;
  userName?: string | null;
}

interface Step {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  points: { icon: React.ReactNode; text: string }[];
}

const steps: Step[] = [
  {
    icon: <Rocket className="w-10 h-10 text-primary" />,
    title: 'Welcome to Prism',
    subtitle: 'Your all-in-one platform for roofing and restoration estimate management.',
    points: [
      { icon: <FileText className="w-4 h-4 text-primary" />, text: 'Parse and analyze insurance estimates in seconds' },
      { icon: <Receipt className="w-4 h-4 text-primary" />, text: 'Build professional retail proposals with your price lists' },
      { icon: <Brain className="w-4 h-4 text-primary" />, text: 'Get AI-powered guidance on claims and coverage' },
    ],
  },
  {
    icon: <Upload className="w-10 h-10 text-primary" />,
    title: 'Step 1: Create Your First Estimate',
    subtitle: 'Head to the Extracta tab and click "New Estimate" to get started.',
    points: [
      { icon: <Upload className="w-4 h-4 text-primary" />, text: 'Upload an insurance estimate PDF or paste the raw text' },
      { icon: <FileText className="w-4 h-4 text-primary" />, text: 'The parser handles Xactimate-style estimates automatically' },
      { icon: <ChevronRight className="w-4 h-4 text-primary" />, text: 'Click "Parse" to extract all line items and totals' },
    ],
  },
  {
    icon: <Search className="w-10 h-10 text-primary" />,
    title: 'Step 2: Review & Organize',
    subtitle: 'Your estimate is broken down into organized trade categories.',
    points: [
      { icon: <Search className="w-4 h-4 text-primary" />, text: 'Toggle trades on/off to see how they affect totals' },
      { icon: <FileText className="w-4 h-4 text-primary" />, text: 'Edit line items, descriptions, and quantities as needed' },
      { icon: <ChevronRight className="w-4 h-4 text-primary" />, text: 'Use "Sort by Trade" to auto-organize your breakdown' },
    ],
  },
  {
    icon: <Download className="w-10 h-10 text-primary" />,
    title: 'Step 3: Export & Share',
    subtitle: 'Generate branded PDF reports to share with homeowners and adjusters.',
    points: [
      { icon: <Download className="w-4 h-4 text-primary" />, text: 'Click "Preview PDF" to generate your professional report' },
      { icon: <FileText className="w-4 h-4 text-primary" />, text: 'PDFs include your company logo, colors, and branding' },
      { icon: <ChevronRight className="w-4 h-4 text-primary" />, text: 'Upload a property photo to personalize each report' },
    ],
  },
  {
    icon: <Rocket className="w-10 h-10 text-primary" />,
    title: "You're All Set!",
    subtitle: 'Explore the platform and check Arcane University anytime for help.',
    points: [
      { icon: <FileText className="w-4 h-4 text-primary" />, text: 'Extracta — Parse and manage insurance estimates' },
      { icon: <Receipt className="w-4 h-4 text-primary" />, text: 'Axiom — Build retail proposals with price lists' },
      { icon: <Brain className="w-4 h-4 text-primary" />, text: 'Kratos GPT — AI-powered claim consulting' },
    ],
  },
];

export const OnboardingWizard = ({ open, onClose, onDismissPermanently, userName }: OnboardingWizardProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const step = steps[currentStep];
  const isFirst = currentStep === 0;
  const isLast = currentStep === steps.length - 1;

  const goTo = (next: number) => {
    setDirection(next > currentStep ? 1 : -1);
    setCurrentStep(next);
  };

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      goTo(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (!isFirst) goTo(currentStep - 1);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diff = touchStartX.current - touchEndX.current;
    const MIN_SWIPE = 50;
    if (diff > MIN_SWIPE && !isLast) {
      goTo(currentStep + 1);
    } else if (diff < -MIN_SWIPE && !isFirst) {
      goTo(currentStep - 1);
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 80 : -80, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -80 : 80, opacity: 0 }),
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent
        className="sm:max-w-lg p-0 overflow-hidden gap-0 max-h-[90vh] overflow-y-auto"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Progress bar */}
        <div className="flex gap-1 px-6 pt-6">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i <= currentStep ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentStep}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <div className="px-6 pt-6 pb-2 text-center">
              <div className="flex justify-center mb-4">{step.icon}</div>
              <h2 className="text-xl font-display font-bold text-foreground tracking-wide">
                {isFirst && userName ? `Welcome, ${userName}!` : step.title}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">{step.subtitle}</p>
            </div>

            <div className="px-6 pb-4 space-y-3">
              {step.points.map((point, i) => (
                <div key={i} className="flex items-start gap-3 bg-muted/50 rounded-lg p-3">
                  <div className="mt-0.5 flex-shrink-0">{point.icon}</div>
                  <p className="text-sm text-foreground">{point.text}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col gap-3 px-6 pb-6 pt-2">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={handleBack}
              disabled={isFirst}
              className="flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </Button>

            <span className="text-xs text-muted-foreground">
              {currentStep + 1} of {steps.length}
            </span>

            <Button onClick={handleNext} className="flex items-center gap-1">
              {isLast ? 'Get Started' : 'Next'}
              {!isLast && <ChevronRight className="w-4 h-4" />}
            </Button>
          </div>

          <div className="flex items-center justify-center gap-4">
            <Button
              variant="link"
              size="sm"
              onClick={onClose}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Skip
            </Button>
            {onDismissPermanently && (
              <Button
                variant="link"
                size="sm"
                onClick={onDismissPermanently}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Don't show this again
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
