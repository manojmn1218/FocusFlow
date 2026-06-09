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
      } catch (err) {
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
      } catch (err: any) {
        return { success: false, message: err.message || 'Login failed' };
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
      } catch (err: any) {
        return { success: false, message: err.message || 'Registration failed' };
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
      } catch (err: any) {
        toast.error(err.message || 'Failed to update profile');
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
      } catch (err: any) {
        toast.error(err.message || 'Failed to save survey details');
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
      } catch (err: any) {
        return { success: false, message: err.message || 'Failed to change password' };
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
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete account');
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

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
