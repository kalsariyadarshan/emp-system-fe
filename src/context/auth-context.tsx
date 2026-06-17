'use client';

import { useRouter } from 'next/router';
import type { ReactNode } from 'react';
import React, { createContext, useContext, useEffect, useState } from 'react';

import { AUTH_TOKEN_KEY } from '../config/axios.config';
import type {
  AuthContextType,
  LoginWithEmail,
  RegisterWithEmail,
} from '../types/auth';
import type { User } from '../types/user';
import { AuthAPI } from '../utils/auth-api';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);

      if (token) {
        try {
          const response = await AuthAPI.me();
          if (response?.data) {
            setUser(response.data);
            setIsAuthenticated(true);
          }
        } catch (error) {
          console.error('Failed to fetch user profile:', error);
          // Clear invalid token
          localStorage.removeItem(AUTH_TOKEN_KEY);
        }
      }

      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (credentials: LoginWithEmail): Promise<void> => {
    try {
      setIsLoading(true);
      const response = await AuthAPI.loginWithEmail(credentials);
      const { token, user: userData } = response.data;

      // Store token
      localStorage.setItem(AUTH_TOKEN_KEY, token);

      // Update state
      setUser(userData);
      setIsAuthenticated(true);

      // Redirect to dashboard or intended page
      const returnUrl = (router.query.returnUrl as string) || '/';
      router.push(returnUrl);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterWithEmail): Promise<void> => {
    try {
      setIsLoading(true);
      await AuthAPI.register(userData);
      // Registration successful - user can now login immediately
      router.push('/login?message=registration-success');
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || 'Registration failed';
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await AuthAPI.logout();
    } catch (error) {
      // Even if logout fails on server, clear local state
      console.error('Logout error:', error);
    } finally {
      // Clear token and state
      localStorage.removeItem(AUTH_TOKEN_KEY);
      setUser(null);
      setIsAuthenticated(false);

      // Redirect to login
      router.push('/login');
    }
  };

  const updateUser = async (userData: Partial<User>): Promise<void> => {
    try {
      const response = await AuthAPI.updateProfile(userData);
      setUser(response.data);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Update failed';
      throw new Error(errorMessage);
    }
  };

  const value: AuthContextType = {
    // State
    user,
    isLoading,
    isAuthenticated,

    // Actions
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
