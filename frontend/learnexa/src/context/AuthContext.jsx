import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

import authService from "../services/authService";

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session from the saved token on first load
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await authService.getProfile();
        setUser(response.user);
      } catch {
        localStorage.removeItem("token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    const response = await authService.login(email, password);

    if (response.success) {
      localStorage.setItem("token", response.token);
      setUser(response.user);
    }

    return response;
  };

  // Registering also signs the user in (the API returns a token)
  const register = async (username, email, password) => {
    const response = await authService.register(username, email, password);

    if (response.success) {
      localStorage.setItem("token", response.token);
      setUser(response.user);
    }

    return response;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  const updateProfile = async (userData) => {
    const response = await authService.updateProfile(userData);

    if (response.success) {
      setUser(response.user);
    }

    return response;
  };

  const changePassword = (passwords) => authService.changePassword(passwords);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
