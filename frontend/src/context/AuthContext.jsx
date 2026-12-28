import { createContext, useContext, useEffect, useState } from 'react';
import apiClient from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('staysphere_token');
    if (!token) {
      setAuthLoading(false);
      return;
    }

    apiClient
      .get('/auth/me')
      .then((res) => setUser(res.data.data.user))
      .catch(() => {
        localStorage.removeItem('staysphere_token');
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  async function login(email, password) {
    const res = await apiClient.post('/auth/login', { email, password });
    const { user: loggedInUser, token } = res.data.data;
    localStorage.setItem('staysphere_token', token);
    setUser(loggedInUser);
    return loggedInUser;
  }

  async function register({ name, email, password, role = 'guest' }) {
    const res = await apiClient.post('/auth/register', { name, email, password, role });
    const { user: registeredUser, token } = res.data.data;
    localStorage.setItem('staysphere_token', token);
    setUser(registeredUser);
    return registeredUser;
  }

  async function switchRole(nextRole) {
    const res = await apiClient.patch('/auth/role', { role: nextRole });
    const { user: updatedUser, token } = res.data.data;
    localStorage.setItem('staysphere_token', token);
    setUser(updatedUser);
    return updatedUser;
  }

  function logout() {
    localStorage.removeItem('staysphere_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, authLoading, login, register, switchRole, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
