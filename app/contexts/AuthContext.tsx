"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter as useNextRouter } from 'next/navigation';
import { useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useDjangoUserId } from '@/store/djangoUserIdStore';

interface AuthContextType {
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  googleLogin: (credentialResponse: any) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Environment-based API URL configuration
const AUTH_API_URL = process.env.NEXT_PUBLIC_BUILDFAST_API_URL || (
  process.env.NODE_ENV === 'production' 
    ? 'https://buildfastlabs.com'  // Production BuildFast server
    : 'http://localhost:8000'      // Local development
);

// Log the configuration for debugging (only in development)
if (process.env.NODE_ENV === 'development') {
  console.log('🔐 Auth API URL:', AUTH_API_URL);
  console.log('📦 Environment:', process.env.NODE_ENV);
  console.log('🌐 Explicit URL:', process.env.NEXT_PUBLIC_BUILDFAST_API_URL || 'Not set');
}

// Helper function to extract meaningful error messages from buildfast-core responses
const extractErrorMessage = (errorResponse: any): string => {
  // Handle the new error format with nested error object
  if (errorResponse.error && typeof errorResponse.error === 'object') {
    if (errorResponse.error.message) {
      // For token validation errors and other structured errors
      if (errorResponse.error.message.includes('not valid')) {
        return 'Your session has expired. Please login again.';
      }
      return errorResponse.error.message;
    }
    if (errorResponse.error.type) {
      return `Authentication error: ${errorResponse.error.type}`;
    }
  }
  
  // Handle the original error format
  if (errorResponse.error && typeof errorResponse.error === 'string') {
    // If there are specific field errors, append the most relevant one
    if (errorResponse.details) {
      const details = errorResponse.details;
      
      // Check for common fields and return user-friendly messages
      if (details.email && Array.isArray(details.email)) {
        return details.email[0];
      }
      if (details.password && Array.isArray(details.password)) {
        return details.password[0];
      }
      if (details.non_field_errors && Array.isArray(details.non_field_errors)) {
        const error = details.non_field_errors[0];
        // Make unique constraint errors more user-friendly
        if (error.includes('unique set')) {
          return 'An account with this email already exists.';
        }
        return error;
      }
      
      // If there are other field errors, get the first one
      const firstFieldError = Object.values(details)[0];
      if (Array.isArray(firstFieldError) && firstFieldError.length > 0) {
        return firstFieldError[0];
      }
    }
    
    return errorResponse.error;
  }
  
  // Fallback for unexpected error formats
  return 'An unexpected error occurred. Please try again.';
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useNextRouter();

  const { setDjangoUserId, clearDjangoUserId } = useDjangoUserId();
  const createUserFromDjango = useMutation(api.users.createUserFromDjango);

  // Development auth bypass
  const DEV_BYPASS = process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === 'true';
  const BYPASS_USER_ID = process.env.NEXT_PUBLIC_BYPASS_DJANGO_USER_ID || 'dev-user-bypass';

  // Verify JWT token on mount and set djangoUserId
  useEffect(() => {
    const verifyToken = async () => {
      // Development auth bypass - skip authentication
      if (DEV_BYPASS) {
        console.log('🔓 Auth bypass enabled - impersonating user:', BYPASS_USER_ID);
        setDjangoUserId(BYPASS_USER_ID);
        setIsAuthenticated(true);
        setIsLoading(false);
        return;
      }

      const token = localStorage.getItem('authToken');

      if (!token) {
        setIsLoading(false);
        setIsAuthenticated(false);
        return;
      }

      try {
        // Validate token with buildfast-core auth server
        const response = await fetch(`${AUTH_API_URL}/users/auth/me`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          // /me endpoint returns user data directly, not wrapped in {valid: true, user: {...}}
          if (data && data.id) {
            // Store djangoUserId in Zustand - buildfast-core returns user.id 
            setDjangoUserId(data.id.toString());
            setIsAuthenticated(true);
          } else {
            // Invalid token, clear everything
            localStorage.removeItem('authToken');
            clearDjangoUserId();
            setIsAuthenticated(false);
          }
        } else {
          // Token validation failed
          console.log('Token validation failed with status:', response.status);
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
      const response = await fetch(`${AUTH_API_URL}/users/auth/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email, 
          password,
          app_source: 'TRACKINGS'
        }),
      });

      if (!response.ok) {
        const errorResponse = await response.json();
        const errorMessage = extractErrorMessage(errorResponse);
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      // Store JWT token - buildfast-core returns tokens.access instead of token
      localStorage.setItem('authToken', data.tokens.access);
      
      // Store djangoUserId in Zustand - buildfast-core returns user.id instead of user.djangoUserId
      setDjangoUserId(data.user.id.toString());
      setIsAuthenticated(true);

      // Note: We don't create users on login.
      // If they can login to Django but don't exist in Convex,
      // they need to sign up properly through our system.

      // Navigate to dashboard (client-side navigation, no hard refresh)
      router.push('/dashboard');
    } catch (error: any) {
      console.error('Login error:', error);
      // Handle network errors
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Unable to connect to the server. Please check your internet connection and try again.');
      }
      throw error;
    }
  };

  const signup = async (email: string, password: string) => {
    try {
      const response = await fetch(`${AUTH_API_URL}/users/auth/register/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email, 
          password,
          first_name: '',
          last_name: '',
          app_source: 'TRACKINGS'
        }),
      });

      if (!response.ok) {
        const errorResponse = await response.json();
        const errorMessage = extractErrorMessage(errorResponse);
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      // Store JWT token - buildfast-core returns tokens.access instead of token
      localStorage.setItem('authToken', data.tokens.access);
      
      // Store djangoUserId in Zustand - buildfast-core returns user.id instead of user.djangoUserId
      setDjangoUserId(data.user.id.toString());
      setIsAuthenticated(true);

      // Create user in Convex (only on signup)
      await createUserFromDjango({
        djangoUserId: data.user.id.toString(),
        email: data.user.email,
      });

      // Navigate to dashboard (client-side navigation, no hard refresh)
      router.push('/dashboard');
    } catch (error: any) {
      console.error('Signup error:', error);
      // Handle network errors
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Unable to connect to the server. Please check your internet connection and try again.');
      }
      throw error;
    }
  };

  const googleLogin = async (credentialResponse: any) => {
    try {
      const response = await fetch(`${AUTH_API_URL}/users/auth/google/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          token: credentialResponse.credential,
          app_source: 'TRACKINGS'
        }),
      });

      if (!response.ok) {
        const errorResponse = await response.json();
        const errorMessage = extractErrorMessage(errorResponse);
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      // Store JWT token
      localStorage.setItem('authToken', data.tokens.access);
      
      // Store djangoUserId in Zustand
      setDjangoUserId(data.user.id.toString());
      setIsAuthenticated(true);

      // Create user in Convex if this is a new user
      try {
        await createUserFromDjango({
          djangoUserId: data.user.id.toString(),
          email: data.user.email,
        });
      } catch (convexError: any) {
        // If user already exists in Convex, that's fine
        if (!convexError.message?.includes('already exists')) {
          console.error('Failed to create user in Convex:', convexError);
        }
      }

      // Navigate to dashboard (client-side navigation, no hard refresh)
      router.push('/dashboard');
    } catch (error: any) {
      console.error('Google login error:', error);
      // Handle network errors
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Unable to connect to the server. Please check your internet connection and try again.');
      }
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    clearDjangoUserId();
    setIsAuthenticated(false);
    // Navigate to auth page (client-side navigation)
    router.push('/auth');
  };

  return (
    <AuthContext.Provider 
      value={{
        isLoading,
        isAuthenticated,
        login,
        signup,
        googleLogin,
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