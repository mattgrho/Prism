import { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { VIEWS, ViewType } from '@/lib/constants';
import { LogOut, Settings, UserCircle, Menu, X, Clipboard, GraduationCap, Users } from 'lucide-react';
import prismLogo from '@/assets/prism-logo-dark.png';

interface NavbarProps {
  user: User;
  isAdmin: boolean;
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  onSignOut: () => void;
  displayName?: string | null;
}

export const Navbar = ({
  user,
  isAdmin,
  currentView,
  onViewChange,
  onSignOut,
  displayName
}: NavbarProps) => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogoClick = () => {
    navigate('/');
  };

  const handleNavClick = (view: ViewType) => {
    setMobileMenuOpen(false);
    onViewChange(view);
  };

  const isActive = (view: ViewType) => currentView === view;

  return (
    <>
      <motion.nav
        className="h-14 md:h-[72px] flex items-center justify-between px-4 md:px-8 bg-[#0A1628] border-b border-[#F97316]/20 relative overflow-hidden"
        initial={{ y: -72 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Subtle animated gradient line at bottom */}
        <motion.div
          className="absolute bottom-0 left-0 h-[2px]"
          style={{ background: 'linear-gradient(90deg, transparent, hsl(var(--accent)), transparent)' }}
          animate={{ left: ['-30%', '100%'] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          initial={{ width: '30%' }}
        />

        <a 
          href="#" 
          className="flex items-center gap-3 no-underline cursor-pointer group" 
          onClick={(e) => {
            e.preventDefault();
            handleLogoClick();
          }}
        >
          <motion.img
            src={prismLogo}
            alt="Prism"
            className="w-8 h-8 md:w-10 md:h-10 object-contain"
            whileHover={{ scale: 1.1, rotate: 5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 15 }}
          />
          <span className="font-display text-base md:text-lg text-white tracking-wider">PRISM</span>
        </a>
        
        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-6">
          {[
            { view: VIEWS.DASHBOARD, icon: <Clipboard className="w-5 h-5" />, label: 'My Estimates' },
            { view: VIEWS.CLIENTS, icon: <Users className="w-5 h-5" />, label: 'Clients' },
            { view: VIEWS.PROFILE, icon: <UserCircle className="w-5 h-5" />, label: 'My Profile' },
          ].map((item) => (
            <motion.button
              key={item.label}
              onClick={() => onViewChange(item.view)}
              className={`nav-link-app flex items-center gap-2 relative ${isActive(item.view) ? 'active' : ''}`}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            >
              {item.icon}
              <span>{item.label}</span>
              {isActive(item.view) && (
                <motion.div
                  className="absolute -bottom-1 left-0 right-0 h-[2px] bg-accent rounded-full"
                  layoutId="navIndicator"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
            </motion.button>
          ))}

          {isAdmin && (
            <motion.button 
              onClick={() => onViewChange(VIEWS.SETTINGS)} 
              className={`nav-link-app flex items-center gap-2 relative ${isActive(VIEWS.SETTINGS) ? 'active' : ''}`}
              whileHover={{ y: -2, rotate: 90 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            >
              <Settings className="w-5 h-5" />
              <span className="sr-only">Settings</span>
              {isActive(VIEWS.SETTINGS) && (
                <motion.div
                  className="absolute -bottom-1 left-0 right-0 h-[2px] bg-accent rounded-full"
                  layoutId="navIndicator"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
            </motion.button>
          )}
          
          <div className="text-white/60 text-sm hidden lg:block border-l border-white/20 pl-6">
            {displayName || user.email}
          </div>
          
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button onClick={onSignOut} size="sm" className="flex items-center gap-2 bg-white/10 text-white hover:bg-white/20 border border-white/20">
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </Button>
          </motion.div>
        </div>

        {/* Mobile Menu Button */}
        <motion.button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
          className="md:hidden p-2 text-white" 
          aria-label="Toggle menu"
          whileTap={{ scale: 0.9 }}
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </motion.button>
      </motion.nav>

      {/* Mobile Navigation Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            className="fixed inset-0 z-50 bg-[#0A1628] pt-14 md:hidden overflow-y-auto"
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex flex-col p-6 gap-4">
              {/* User Info */}
              <motion.div
                className="text-center pb-4 border-b border-white/20"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <p className="text-white/60 text-sm truncate">{displayName || user.email}</p>
              </motion.div>

              {[
                { view: VIEWS.DASHBOARD, icon: <Clipboard className="w-5 h-5" />, label: 'My Estimates' },
                { view: VIEWS.CLIENTS, icon: <Users className="w-5 h-5" />, label: 'Clients' },
                { view: VIEWS.PROFILE, icon: <UserCircle className="w-5 h-5" />, label: 'My Profile' },
                ...(isAdmin ? [{ view: VIEWS.SETTINGS, icon: <Settings className="w-5 h-5" />, label: 'Admin Settings' }] : []),
              ].map((item, i) => (
                <motion.button
                  key={item.label}
                  onClick={() => handleNavClick(item.view)}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${isActive(item.view) ? 'bg-accent/20 text-accent' : 'text-white hover:bg-white/10'}`}
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                >
                  {item.icon}
                  <span className="text-lg">{item.label}</span>
                </motion.button>
              ))}
              
              <motion.div
                className="pt-4 mt-auto"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                <Button 
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignOut();
                  }} 
                  className="w-full flex items-center justify-center gap-2 bg-white/10 text-white hover:bg-white/20 border border-white/20"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Sign Out</span>
                </Button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
