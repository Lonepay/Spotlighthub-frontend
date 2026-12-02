'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, auth, LoginResult, requiresTwoFactor } from '@/lib/auth';
import { passkeys } from '@/lib/passkeys';

// 20 minutes of no mouse/keyboard/touch/scroll activity locks the app. The
// emailed code is only sent when the person taps to continue - not the
// moment it locks, which flooded inboxes for anyone who left a tab open.
// The lock is kept by the server on the sign-in token (it also locks a
// token unused for 20 minutes), so refreshing the page doesn't clear it.
const IDLE_LIMIT_MS = 20 * 60 * 1000;
// While active, tell the server at most this often.
const ACTIVE_PING_MS = 5 * 60 * 1000;
const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'scroll', 'touchstart'] as const;

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  completeTwoFactorLogin: (email: string, otp: string) => Promise<User>;
  loginWithPasskey: () => Promise<User>;
  register: (name: string, email: string, phone: string, password: string, passwordConfirmation: string, role?: 'attendee' | 'organizer' | 'admin', country?: string, emailCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  locked: boolean;
  unlockSession: (otp: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const lastActivityRef = useRef(Date.now());
  const lastPingRef = useRef(Date.now());
  const lockingRef = useRef(false);

  const refreshUser = async () => {
    const userData = await auth.getUser();
    setUser(userData);
    if (userData?.session_locked) setLocked(true);
  };

  // Any signed-in request the server refuses as locked shows the lock screen.
  useEffect(() => {
    const onLocked = () => setLocked(true);
    window.addEventListener('session-locked', onLocked);
    return () => window.removeEventListener('session-locked', onLocked);
  }, []);

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
  }, []);

  // Pick up changes made elsewhere (KYC approved, role changed) when the
  // person comes back to the tab - at most once a minute - instead of only
  // after a reload or a fresh sign-in.
  useEffect(() => {
    let last = Date.now();
    const onFocus = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 60_000 || !localStorage.getItem('token')) return;
      last = Date.now();
      auth.getUser().then((fresh) => {
        if (!fresh) return;
        setUser(fresh);
        if (fresh.session_locked) setLocked(true);
      }).catch(() => {});
    };
    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onFocus);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Idle detection only runs for a logged-in, not-already-locked user —
  // once locked, further mouse/keyboard activity must NOT silently clear it
  // on its own; only a correct OTP (via unlockSession) may.
  useEffect(() => {
    if (!user || locked) return;

    const markActive = () => {
      lastActivityRef.current = Date.now();
      if (Date.now() - lastPingRef.current >= ACTIVE_PING_MS) {
        lastPingRef.current = Date.now();
        auth.pingActive().catch(() => {});
      }
    };
    ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, markActive, { passive: true }));

    const interval = setInterval(() => {
      if (Date.now() - lastActivityRef.current >= IDLE_LIMIT_MS && !lockingRef.current) {
        setLocked(true);
        // Lock it on the server too, so a refresh can't get past it.
        auth.markIdle().catch(() => {});
      }
    }, 30_000);

    return () => {
      ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, markActive));
      clearInterval(interval);
    };
  }, [user, locked]);

  const unlockSession = async (otp: string) => {
    await auth.unlockSession(otp);
    lastActivityRef.current = Date.now();
    lastPingRef.current = Date.now();
    setLocked(false);
    // Pages that failed while locked load again with a fresh user.
    refreshUser().catch(() => {});
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await auth.login(email, password);
      if (!requiresTwoFactor(response)) {
        setUser(response.user);
      }
      return response;
    } catch (error: any) {
      // Re-throw the error so the login page can handle it
      throw error;
    }
  };

  const completeTwoFactorLogin = async (email: string, otp: string) => {
    const response = await auth.verifyLoginOtp(email, otp);
    setUser(response.user);
    return response.user;
  };

  const loginWithPasskey = async () => {
    const signedIn = await passkeys.signIn();
    setUser(signedIn);
    return signedIn;
  };

  const register = async (name: string, email: string, phone: string, password: string, passwordConfirmation: string, role: 'attendee' | 'organizer' | 'admin' = 'attendee', country?: string, emailCode?: string) => {
    const response = await auth.register(name, email, phone, password, passwordConfirmation, role, country, emailCode);
    setUser(response.user);
  };

  const logout = async () => {
    await auth.logout();
    setUser(null);
    setLocked(false);
    router.push('/');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, completeTwoFactorLogin, loginWithPasskey, register, logout, refreshUser, locked, unlockSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

