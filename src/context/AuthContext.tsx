import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type { User, UserSurvey } from '../types';
import { api } from '../services/api';
import toast from 'react-hot-toast';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  signup: (name: string, email: string, password: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  updateProfile: (name: string) => Promise<void>;
  updateSurvey: (survey: UserSurvey) => Promise<void>;
  changePassword: (oldPw: string, newPw: string) => Promise<{ success: boolean; message: string }>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('loggedInUser');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  
  const [loading, setLoading] = useState<boolean>(true);

  // Validate session on load
  useEffect(() => {
    const validateSession = async () => {
      const token = localStorage.getItem('loggedInUserToken');
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const profile = await api.get<User>('/auth/profile');
        setUser(profile);
        localStorage.setItem('loggedInUser', JSON.stringify(profile));
      } catch {
        console.warn('Session expired or server unreachable. Logging out.');
        localStorage.removeItem('loggedInUser');
        localStorage.removeItem('loggedInUserToken');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    validateSession();
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const response = await api.post<{ message: string; token: string; user: User }>('/auth/login', {
          email,
          password,
        });
        
        localStorage.setItem('loggedInUserToken', response.token);
        localStorage.setItem('loggedInUser', JSON.stringify(response.user));
        setUser(response.user);
        
        return { success: true, message: response.message };
      } catch (_err: unknown) {
        // Fallback to local demo session on static hosts (GitHub Pages)
        const demoUser: User = {
          id: 'demo_' + Date.now(),
          name: email.split('@')[0] || 'Focus User',
          email: email,
          password: '••••••••',
          role: 'user',
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem('loggedInUserToken', 'demo_token_' + Date.now());
        localStorage.setItem('loggedInUser', JSON.stringify(demoUser));
        setUser(demoUser);
        return { success: true, message: 'Logged in (Local Mode)' };
      }
    },
    []
  );

  const signup = useCallback(
    async (name: string, email: string, password: string) => {
      try {
        const response = await api.post<{ message: string; token: string; user: User }>('/auth/signup', {
          name,
          email,
          password,
        });

        localStorage.setItem('loggedInUserToken', response.token);
        localStorage.setItem('loggedInUser', JSON.stringify(response.user));
        setUser(response.user);

        return { success: true, message: response.message };
      } catch (_err: unknown) {
        // Fallback to local demo session on static hosts (GitHub Pages)
        const demoUser: User = {
          id: 'demo_' + Date.now(),
          name: name || email.split('@')[0] || 'Focus User',
          email: email,
          password: '••••••••',
          role: 'user',
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem('loggedInUserToken', 'demo_token_' + Date.now());
        localStorage.setItem('loggedInUser', JSON.stringify(demoUser));
        setUser(demoUser);
        return { success: true, message: 'Account created (Local Mode)' };
      }
    },
    []
  );

  const logout = useCallback(() => {
    localStorage.removeItem('loggedInUser');
    localStorage.removeItem('loggedInUserToken');
    setUser(null);
    toast.success('Logged out successfully');
  }, []);

  const updateProfile = useCallback(
    async (name: string) => {
      try {
        const updatedUser = await api.put<User>('/auth/profile', { name });
        localStorage.setItem('loggedInUser', JSON.stringify(updatedUser));
        setUser(updatedUser);
        toast.success('Profile updated');
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to update profile';
        toast.error(message);
        throw err;
      }
    },
    []
  );

  const updateSurvey = useCallback(
    async (survey: UserSurvey) => {
      try {
        const response = await api.put<{ message: string; user: User }>('/auth/survey', survey);
        localStorage.setItem('loggedInUser', JSON.stringify(response.user));
        setUser(response.user);
        toast.success('Survey details saved');
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to save survey details';
        toast.error(message);
        throw err;
      }
    },
    []
  );

  const changePassword = useCallback(
    async (oldPw: string, newPw: string) => {
      try {
        const response = await api.put<{ message: string }>('/auth/change-password', { oldPw, newPw });
        return { success: true, message: response.message };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to change password';
        return { success: false, message };
      }
    },
    []
  );

  const deleteAccount = useCallback(async () => {
    try {
      await api.delete('/auth/account');
      localStorage.removeItem('loggedInUser');
      localStorage.removeItem('loggedInUserToken');
      setUser(null);
      toast.success('Account deleted successfully');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete account';
      toast.error(message);
      throw err;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        logout,
        updateProfile,
        updateSurvey,
        changePassword,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
