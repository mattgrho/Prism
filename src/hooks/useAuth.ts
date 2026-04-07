import { useState, useEffect, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const checkAdminRole = async (userId: string) => {
    try {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();
      
      setIsAdmin(!!data);
    } catch (error) {
      console.error('Error checking admin role:', error);
      setIsAdmin(false);
    }
  };

  const notifyAdminsOfUserActivity = async (
    eventType: 'signup' | 'first_login',
    userEmail: string,
    userName?: string,
    companyName?: string
  ) => {
    try {
      const { error } = await supabase.functions.invoke('notify-admin-user-activity', {
        body: {
          event_type: eventType,
          user_email: userEmail,
          user_name: userName,
          company_name: companyName,
        },
      });
      if (error) {
        console.error('Error notifying admins:', error);
      }
    } catch (error) {
      console.error('Error calling notify-admin-user-activity:', error);
    }
  };

  const checkAndHandleFirstLogin = async (userId: string, userEmail: string) => {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('first_login_at, first_name, last_name')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile for first login check:', error);
      }

      if (profile?.first_login_at) {
        return;
      }

      await supabase
        .from('profiles')
        .update({ first_login_at: new Date().toISOString() })
        .eq('id', userId);

      const { data: userCompany } = await supabase
        .from('user_companies')
        .select('company_id, companies(name)')
        .eq('user_id', userId)
        .maybeSingle();

      const companyName = (userCompany?.companies as { name?: string } | null)?.name;
      const userName = profile?.first_name && profile?.last_name
        ? `${profile.first_name} ${profile.last_name}`.trim()
        : profile?.first_name || undefined;

      await notifyAdminsOfUserActivity('first_login', userEmail, userName, companyName);
    } catch (error) {
      console.error('Error handling first login:', error);
    }
  };

  const clearAuthState = useCallback(() => {
    setUser(null);
    setSession(null);
    setIsAdmin(false);
  }, []);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('Auth state change:', event);
        
        // Handle session expiration and sign out events
        if (event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED' && !session) {
          clearAuthState();
          setIsLoading(false);
          return;
        }

        setSession(session);
        setUser(session?.user ?? null);
        
        // Check admin status from database
        if (session?.user) {
          setTimeout(async () => {
            checkAdminRole(session.user.id);

            const { data: profile, error } = await supabase
              .from('profiles')
              .select('is_active')
              .eq('id', session.user.id)
              .maybeSingle();

            if (error) {
              console.error('Error checking active profile state:', error);
              return;
            }

            if (profile?.is_active === false) {
              await supabase.auth.signOut();
              clearAuthState();
              setIsLoading(false);
              return;
            }
          }, 0);
          
          // Check for first login on SIGNED_IN event
          if (event === 'SIGNED_IN') {
            setTimeout(() => {
              checkAndHandleFirstLogin(session.user.id, session.user.email || '');
            }, 0);
          }
        } else {
          setIsAdmin(false);
        }
        
        setIsLoading(false);
      }
    );

    // Check if session-only mode was set (Remember Me unchecked)
    const wasSessionOnly = localStorage.getItem('auth_was_session_only');
    const isStillSessionOnly = sessionStorage.getItem('auth_session_only');
    
    if (wasSessionOnly === 'true' && !isStillSessionOnly) {
      console.log('Session-only mode detected, clearing session after browser restart');
      supabase.auth.signOut();
      localStorage.removeItem('auth_was_session_only');
      clearAuthState();
      setIsLoading(false);
      return () => subscription.unsubscribe();
    }

    // THEN check for existing session and validate it
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error || !session) {
        clearAuthState();
        setIsLoading(false);
        return;
      }

      const expiresAt = session.expires_at;
      if (expiresAt && expiresAt * 1000 < Date.now()) {
        console.log('Session expired, clearing auth state');
        supabase.auth.signOut();
        clearAuthState();
        setIsLoading(false);
        return;
      }

      setSession(session);
      setUser(session.user);
      
      if (session.user) {
        setTimeout(() => {
          checkAdminRole(session.user.id);
        }, 0);
      }
      
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [clearAuthState]);

  const signIn = useCallback(async (email: string, password: string, rememberMe: boolean = true) => {
    if (!rememberMe) {
      sessionStorage.setItem('auth_session_only', 'true');
      localStorage.setItem('auth_was_session_only', 'true');
    } else {
      sessionStorage.removeItem('auth_session_only');
      localStorage.removeItem('auth_was_session_only');
    }
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    // Check if user is deactivated after successful sign-in
    if (data?.user && !error) {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('is_active')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileError) {
        console.error('Error checking profile during sign-in:', profileError);
      }

      if (profile?.is_active === false) {
        await supabase.auth.signOut();
        clearAuthState();
        return { data: null, error: { message: 'Your account has been deactivated. Please contact an administrator.' } as any };
      }
    }
    
    return { data, error };
  }, []);

  const signUp = useCallback(async (email: string, password: string, metadata?: { first_name?: string; last_name?: string }) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: metadata,
      }
    });
    return { data, error };
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setIsAdmin(false);
    return { error };
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { data, error };
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    return { data, error };
  }, []);

  return {
    user,
    session,
    isLoading,
    isAdmin,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    notifyAdminsOfUserActivity,
  };
};
