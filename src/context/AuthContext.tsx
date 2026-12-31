import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { fetchProfile, updateProfile as updateProfileApi } from '../lib/api';
import {
  demoSignIn,
  demoSignOut,
  demoSignUp,
  readDemoSession,
} from '../lib/demoStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AppUser } from '../lib/types';

interface SignUpInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: { fullName: string; phone: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'The email or password you entered is incorrect.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return 'Please enter a valid email address.';
  }
  if (lower.includes('rate limit') || lower.includes('over_email_send_rate_limit')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return message || 'Something went wrong. Please try again.';
}

function userFromAuth(authUser: User, profile: { fullName: string; phone: string; role: string } | null): AppUser {
  const metadata = authUser.user_metadata ?? {};
  const email = authUser.email ?? '';
  return {
    id: authUser.id,
    email,
    fullName:
      profile?.fullName ||
      (typeof metadata.full_name === 'string' ? metadata.full_name : '') ||
      email.split('@')[0] ||
      'Client',
    phone: profile?.phone || (typeof metadata.phone === 'string' ? metadata.phone : '') || '',
    role: profile?.role === 'admin' ? 'admin' : 'customer',
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(() =>
    isSupabaseConfigured ? null : readDemoSession(),
  );
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const hydrateSupabaseUser = useCallback(async (authUser: User) => {
    let profile: { fullName: string; phone: string; role: string } | null = null;
    try {
      profile = await fetchProfile(authUser.id);
    } catch {
      profile = null;
    }
    setUser(userFromAuth(authUser, profile));
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) return;
    let active = true;

    const init = async () => {
      try {
        const { data } = await client.auth.getSession();
        if (active && data.session?.user) {
          await hydrateSupabaseUser(data.session.user);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();

    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        return;
      }
      if (session?.user) {
        void hydrateSupabaseUser(session.user);
      } else if (event === 'SIGNED_IN') {
        setUser(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateSupabaseUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      const nextUser = await demoSignIn(email, password);
      setUser(nextUser);
      return;
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(normalizeAuthError(error.message));
    if (!data.user) throw new Error('Sign in failed. Please try again.');
    await hydrateSupabaseUser(data.user);
  }, [hydrateSupabaseUser]);

  const signUp = useCallback(
    async (input: SignUpInput) => {
      if (!isSupabaseConfigured || !supabase) {
        const nextUser = await demoSignUp(input);
        setUser(nextUser);
        return { needsConfirmation: false };
      }
      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: { full_name: input.fullName.trim(), phone: input.phone.trim() },
        },
      });
      if (error) throw new Error(normalizeAuthError(error.message));
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error('An account with this email already exists. Try signing in instead.');
      }
      if (data.session?.user) {
        await hydrateSupabaseUser(data.session.user);
        return { needsConfirmation: false };
      }
      return { needsConfirmation: true };
    },
    [hydrateSupabaseUser],
  );

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      demoSignOut();
      setUser(null);
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(normalizeAuthError(error.message));
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: { fullName: string; phone: string }) => {
      if (!user) throw new Error('Please sign in to update your profile.');
      const profile = await updateProfileApi(user.id, patch);
      setUser((current) =>
        current
          ? { ...current, fullName: profile.fullName, phone: profile.phone, role: profile.role }
          : current,
      );
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, signIn, signUp, signOut, updateProfile }),
    [user, loading, signIn, signUp, signOut, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
