import { createContext, useContext, useEffect, useState, type ReactNode, useCallback } from 'react';
import { apiClient } from '@/lib/api-client';

interface User {
  id: string;
  email: string;
  full_name?: string;
  role?: string;
}

interface AuthResponse {
  access_token: string;
  user: User;
}

interface AuthContextType {
  user: User | null;
  profile: User | null;
  roles: string[];
  isLoading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      const userData = await apiClient.get<User>('/auth/me');
      setUser(userData);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      localStorage.removeItem('auth_token');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const signUp = async (email: string, password: string, full_name: string) => {
    try {
      const response = await apiClient.post<AuthResponse>('/auth/register', { email, password, full_name });
      localStorage.setItem('auth_token', response.access_token);
      setUser(response.user);
      return { error: null };
    } catch (error: any) {
      return { error: error.message || 'Signup failed' };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const response = await apiClient.post<AuthResponse>('/auth/login', { email, password });
      localStorage.setItem('auth_token', response.access_token);
      setUser(response.user);
      return { error: null };
    } catch (error: any) {
      return { error: error.message || 'Signin failed' };
    }
  };

  const signOut = async () => {
    localStorage.removeItem('auth_token');
    setUser(null);
  };

  const hasRole = (role: string) => {
    const userRole = user?.role?.toLowerCase();
    const searchRole = role.toLowerCase();
    return userRole === 'super admin' || userRole === 'admin' || userRole === searchRole;
  };

  const roles = user?.role ? [user.role.toLowerCase()] : [];
  const profile = user;

  return (
    <AuthContext.Provider value={{ user, profile, roles, isLoading, signUp, signIn, signOut, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

