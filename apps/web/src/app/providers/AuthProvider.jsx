import { useEffect, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';

import { loginUser, registerUser, getCurrentUser } from '../../features/auth/services/authService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      const token = localStorage.getItem('taskflow-token');

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
      } catch {
        localStorage.removeItem('taskflow-token');
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, []);

  async function login(credentials) {
    const response = await loginUser(credentials);

    localStorage.setItem('taskflow-token', response.accessToken);
    setUser(response.user);

    return response.user;
  }

  async function register(userData) {
    const response = await registerUser(userData);

    localStorage.setItem('taskflow-token', response.accessToken);
    setUser(response.user);

    return response.user;
  }

  function logout() {
    localStorage.removeItem('taskflow-token');
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
