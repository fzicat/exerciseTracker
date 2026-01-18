/**
 * Authentication hook for managing user login state.
 */

import { useState, useEffect, useCallback } from 'react';
import { verifyAuth } from '../api';
import {
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  getUserInfo,
  setUserInfo,
  clearUserInfo,
} from '../storage';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

/**
 * Hook for managing authentication state.
 *
 * @returns {Object} Auth state and methods
 */
export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  /**
   * Verify token with backend on mount.
   */
  useEffect(() => {
    async function checkAuth() {
      const token = getAuthToken();
      const cachedUser = getUserInfo();

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        // Verify with backend
        const response = await verifyAuth();

        if (response.authenticated) {
          setIsAuthenticated(true);
          setUser(response.user);
          setUserInfo(response.user);
        } else {
          // Token invalid
          clearAuthToken();
          clearUserInfo();
        }
      } catch (error) {
        console.error('Auth verification failed:', error);
        // On error, use cached user if available (offline support)
        if (cachedUser && error.message.includes('fetch')) {
          setIsAuthenticated(true);
          setUser(cachedUser);
        } else {
          clearAuthToken();
          clearUserInfo();
        }
      } finally {
        setLoading(false);
      }
    }

    checkAuth();
  }, []);

  /**
   * Listen for auth-error events from API.
   */
  useEffect(() => {
    function handleAuthError() {
      setIsAuthenticated(false);
      setUser(null);
    }

    window.addEventListener('auth-error', handleAuthError);
    return () => window.removeEventListener('auth-error', handleAuthError);
  }, []);

  /**
   * Handle Google login callback.
   */
  const login = useCallback(async (credentialResponse) => {
    const token = credentialResponse.credential;

    // Store token
    setAuthToken(token);

    try {
      // Verify with backend
      const response = await verifyAuth();

      if (response.authenticated) {
        setIsAuthenticated(true);
        setUser(response.user);
        setUserInfo(response.user);
        return { success: true };
      } else {
        clearAuthToken();
        return { success: false, error: 'Authentication failed' };
      }
    } catch (error) {
      clearAuthToken();
      return { success: false, error: error.message };
    }
  }, []);

  /**
   * Handle logout.
   */
  const logout = useCallback(() => {
    clearAuthToken();
    clearUserInfo();
    setIsAuthenticated(false);
    setUser(null);

    // Revoke Google session if available
    if (window.google?.accounts?.id) {
      window.google.accounts.id.disableAutoSelect();
    }
  }, []);

  /**
   * Initialize Google Sign-In.
   */
  const initializeGoogleSignIn = useCallback((buttonElement, onError) => {
    if (!window.google?.accounts?.id) {
      console.error('Google Identity Services not loaded');
      return;
    }

    if (!GOOGLE_CLIENT_ID) {
      console.error('GOOGLE_CLIENT_ID not configured');
      onError?.('Google Sign-In not configured');
      return;
    }

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async (response) => {
        const result = await login(response);
        if (!result.success) {
          onError?.(result.error);
        }
      },
    });

    window.google.accounts.id.renderButton(buttonElement, {
      theme: 'filled_black',
      size: 'large',
      type: 'standard',
      text: 'signin_with',
      shape: 'rectangular',
      width: 280,
    });
  }, [login]);

  return {
    isAuthenticated,
    user,
    loading,
    login,
    logout,
    initializeGoogleSignIn,
  };
}
