import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getMe, User } from '../services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: () => {},
  logout: () => {},
  isAuthenticated: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('quiver_access_token');
    if (token) {
      getMe()
        .then(setUser)
        .catch(() => {
          localStorage.removeItem('quiver_access_token');
          localStorage.removeItem('quiver_refresh_token');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = (user: User, accessToken: string, refreshToken: string) => {
    localStorage.setItem('quiver_access_token', accessToken);
    localStorage.setItem('quiver_refresh_token', refreshToken);
    setUser(user);
  };

  const logout = () => {
    localStorage.removeItem('quiver_access_token');
    localStorage.removeItem('quiver_refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
