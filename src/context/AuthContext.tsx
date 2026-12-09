import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from 'react';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

const supabase: SupabaseClient = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);

export type Profile = {
  id: string;
  user_id: string;
  full_name: string;
  username: string;
  phone: string | null;
  vehicle_id: string | null;
  created_at: string;
};

type AuthState = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  profileLoading: boolean;
  profileError: string | null;
  signUp: (input: {
    email: string;
    password: string;
    fullName: string;
    username: string;
    phone: string;
    vehicleId: string;
  }) => Promise<{ error: string | null; confirmationRequired?: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  createProfile: (input: ProfileInput) => Promise<{ error: string | null }>;
  updateProfile: (changes: Partial<Pick<Profile, 'full_name' | 'username' | 'phone' | 'vehicle_id'>>)
    => Promise<{ error: string | null }>;
};

const AuthContext = createContext<AuthState | null>(null);

type ProfileInput = {
  full_name: string;
  username: string;
  phone: string | null;
  vehicle_id: string | null;
};

async function insertProfile(userId: string, input: ProfileInput): Promise<{ profile: Profile | null; error: string | null }> {
  const { error } = await supabase.from('profiles')
    .upsert({ user_id: userId, ...input }, { onConflict: 'user_id', ignoreDuplicates: true });
  if (error) {
    console.error('profile creation failed:', error.code);
    return {
      profile: null,
      error: error.code === '23505'
        ? 'That username is already in use. Choose another to complete your profile.'
        : 'Could not create your profile. Check your details and try again.',
    };
  }
  const result = await supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle();
  if (result.error || !result.data) {
    console.error('profile reload failed:', result.error?.code);
    return { profile: null, error: 'Could not load your profile. Please try again.' };
  }
  return { profile: result.data as Profile, error: null };
}

function friendlyError(message: string): string {
  if (message.includes('User already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (message.includes('invalid')) {
    return 'Please check your email and password (at least 6 characters).';
  }
  if (message.includes('Password should be')) {
    return 'Your password must be at least 6 characters.';
  }
  if (message.includes('rate limit')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (message.includes('Invalid login credentials')) {
    return 'Wrong email or password. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted.current) return;
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted.current) return;
      setSession(newSession);
      if (event === 'SIGNED_OUT') setProfile(null);
    });

    return () => {
      mounted.current = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const user = session?.user;
    if (!user) {
      setProfile(null);
      setProfileLoading(false);
      setProfileError(null);
      return;
    }
    setProfile(null);
    setProfileLoading(true);
    setProfileError(null);
    const load = async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
      if (!active) return;
      if (error) {
        console.error('profile load failed:', error.code);
        setProfileError('Could not load your profile. Reload the page to try again.');
      } else if (data) {
        setProfile(data as Profile);
      } else {
        const metadata = user.user_metadata;
        if (typeof metadata.full_name === 'string' && metadata.full_name.trim() &&
            typeof metadata.username === 'string' && metadata.username.trim()) {
          const result = await insertProfile(user.id, {
            full_name: metadata.full_name.trim(),
            username: metadata.username.trim(),
            phone: typeof metadata.phone === 'string' ? metadata.phone : null,
            vehicle_id: typeof metadata.vehicle_id === 'string' ? metadata.vehicle_id : null,
          });
          if (!active) return;
          setProfile(result.profile);
          setProfileError(result.error);
        } else {
          setProfileError('Please complete your profile to continue.');
        }
      }
      setProfileLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [session?.user]);

  const signUp: AuthState['signUp'] = async (input) => {
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: {
          full_name: input.fullName,
          username: input.username,
          phone: input.phone,
          vehicle_id: input.vehicleId,
        },
      },
    });
    if (error) return { error: friendlyError(error.message) };
    if (data.session) {
      setSession(data.session);
      return { error: null, confirmationRequired: false };
    }
    return { error: null, confirmationRequired: true };
  };

  const signIn: AuthState['signIn'] = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: friendlyError(error.message) };
    setSession(data.session);
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
  };

  const createProfile: AuthState['createProfile'] = async (input) => {
    if (!session?.user?.id) return { error: 'Not signed in.' };
    const result = await insertProfile(session.user.id, input);
    if (!result.error) {
      setProfile(result.profile);
      setProfileError(null);
    }
    return { error: result.error };
  };

  const updateProfile: AuthState['updateProfile'] = async (changes) => {
    if (!session?.user?.id) return { error: 'Not signed in' };
    const { data, error } = await supabase
      .from('profiles')
      .update(changes)
      .eq('user_id', session.user.id)
      .select()
      .maybeSingle();
    if (error || !data) {
      console.error('profile update failed:', error?.code);
      return { error: 'Could not save your changes. Please try again.' };
    }
    setProfile(data as Profile | null);
    return { error: null };
  };

  return (
    <AuthContext.Provider
      value={{ session, profile, loading, profileLoading, profileError, signUp, signIn, signOut, createProfile, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export { supabase };
