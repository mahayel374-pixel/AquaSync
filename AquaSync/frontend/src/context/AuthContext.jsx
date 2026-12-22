import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/services';
import { setUnauthorizedHandler, tokenStorage } from '../api/client';

const AuthContext = createContext(null);

export const getRoleHomePath = (role) => {
  switch (role) {
    case 'COORDINATOR':
      return '/coordinator/dashboard';
    case 'TECHNICIAN':
      return '/technician/dashboard';
    case 'ADMIN':
      return '/admin/users';
    case 'REPORTER':
    default:
      return '/reporter/dashboard';
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser());
  const [token, setToken] = useState(() => tokenStorage.get());
  const [initializing, setInitializing] = useState(true);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
  }, [logout]);

  useEffect(() => {
    const validate = async () => {
      const existingToken = tokenStorage.get();
      if (!existingToken) {
        setInitializing(false);
        return;
      }
      try {
        const profile = await authApi.me();
        const normalized = {
          userId: profile.userId,
          name: profile.name,
          email: profile.email,
          role: profile.role,
        };
        setUser(normalized);
        setToken(existingToken);
        tokenStorage.setUser(normalized, true);
      } catch {
        logout();
      } finally {
        setInitializing(false);
      }
    };
    validate();
  }, [logout]);

  const login = useCallback(async (email, password, remember = true) => {
    const data = await authApi.login({ email, password });
    const profile = {
      userId: data.userId,
      name: data.name,
      email: data.email,
      role: data.role,
    };
    tokenStorage.set(data.token, remember);
    tokenStorage.setUser(profile, remember);
    setToken(data.token);
    setUser(profile);
    return profile;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const data = await authApi.register({ name, email, password });
    const profile = {
      userId: data.userId,
      name: data.name,
      email: data.email,
      role: data.role,
    };
    tokenStorage.set(data.token, true);
    tokenStorage.setUser(profile, true);
    setToken(data.token);
    setUser(profile);
    return profile;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        initializing,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
