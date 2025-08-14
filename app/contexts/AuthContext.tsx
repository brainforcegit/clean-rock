"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useDjangoUserId } from '@/store/djangoUserIdStore';

interface AuthContextType {
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_API_URL = 'http://localhost:8001';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();
  
  const { setDjangoUserId, clearDjangoUserId } = useDjangoUserId();
  const createUserFromDjango = useMutation(api.users.createUserFromDjango);

  // Verify JWT token on mount and set djangoUserId
  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem('authToken');
      
      if (!token) {
        setIsLoading(false);
        setIsAuthenticated(false);
        return;
      }

      try {
        // Validate token with mock auth server
        const response = await fetch(`${AUTH_API_URL}/auth/validate-token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.valid && data.user) {
            // Store djangoUserId in Zustand
            setDjangoUserId(data.user.djangoUserId);
            setIsAuthenticated(true);
          } else {
            // Invalid token, clear everything
            localStorage.removeItem('authToken');
            clearDjangoUserId();
            setIsAuthenticated(false);
          }
        } else {
          // Token validation failed
          localStorage.removeItem('authToken');
          clearDjangoUserId();
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error('Token verification failed:', error);
        localStorage.removeItem('authToken');
        clearDjangoUserId();
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    verifyToken();
  }, [setDjangoUserId, clearDjangoUserId]);

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch(`${AUTH_API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Login failed');
      }

      const data = await response.json();
      
      // Store JWT token
      localStorage.setItem('authToken', data.token);
      
      // Store djangoUserId in Zustand
      setDjangoUserId(data.user.djangoUserId);
      setIsAuthenticated(true);
      
      // Note: We don't create users on login. 
      // If they can login to Django but don't exist in Convex, 
      // they need to sign up properly through our system.
      
      // Hard refresh to ensure localStorage changes are picked up
      window.location.href = '/dashboard';
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const signup = async (email: string, password: string) => {
    try {
      const response = await fetch(`${AUTH_API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email, 
          password,
          first_name: '',
          last_name: ''
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Signup failed');
      }

      const data = await response.json();
      
      // Store JWT token
      localStorage.setItem('authToken', data.token);
      
      // Store djangoUserId in Zustand
      setDjangoUserId(data.user.djangoUserId);
      setIsAuthenticated(true);
      
      // Create user in Convex (only on signup)
      await createUserFromDjango({
        djangoUserId: data.user.djangoUserId,
        email: data.user.email,
      });
      
      // Hard refresh to ensure localStorage changes are picked up
      window.location.href = '/dashboard';
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    clearDjangoUserId();
    setIsAuthenticated(false);
    // Hard refresh to ensure all state is cleared
    window.location.href = '/auth';
  };

  return (
    <AuthContext.Provider 
      value={{
        isLoading,
        isAuthenticated,
        login,
        signup,
        logout,
      }}
    >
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