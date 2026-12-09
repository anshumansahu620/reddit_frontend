import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, clearTokens, getTokens, setTokens } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    const { access } = getTokens();
    if (!access) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const me = await apiRequest('/core/api/me/');
      setUser(me);
      return me;
    } catch {
      clearTokens();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = async (username, password) => {
    const tokens = await apiRequest('/core/api/token/', {
      method: 'POST',
      body: { username, password },
      auth: false,
    });
    setTokens(tokens);
    return loadMe();
  };

  const register = async ({ username, email, password, avatar }) => {
    const payload = { username, email, password };
    if (avatar && avatar.trim()) payload.avatar = avatar.trim();
    return apiRequest('/core/api/register/', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  };

  const verifyOtp = async ({ email, otp }) => {
    return apiRequest('/core/api/verify-otp/', {
      method: 'POST',
      body: { email, otp: Number(otp) },
      auth: false,
    });
  };

  const resendOtp = async (email) => {
    return apiRequest('/core/api/resend-otp/', {
      method: 'POST',
      body: { email },
      auth: false,
    });
  };

  const resetPassword = async ({ password, new_password }) => {
    return apiRequest('/core/api/reset-password/', {
      method: 'POST',
      body: { password, new_password },
    });
  };

  const deleteAccount = async (password) => {
    const res = await apiRequest('/core/api/delete-acc/', {
      method: 'POST',
      body: { password },
    });
    clearTokens();
    setUser(null);
    return res;
  };

  const logout = () => {
    clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        verifyOtp,
        resendOtp,
        resetPassword,
        deleteAccount,
        logout,
        reloadUser: loadMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
