import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore login session
  useEffect(() => {
    const restoreSession = async () => {
      const token = sessionStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/profile");

        setUser(response.data.user);
      } catch {
        sessionStorage.removeItem("token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    const handleExpiredSession = () => {
      setUser(null);
    };

    window.addEventListener(
      "auth-expired",
      handleExpiredSession
    );

    restoreSession();

    return () => {
      window.removeEventListener(
        "auth-expired",
        handleExpiredSession
      );
    };
  }, []);

  // Login
  const login = async (credentials) => {
    const response = await api.post(
      "/auth/login",
      credentials
    );

    sessionStorage.setItem(
      "token",
      response.data.token
    );

    setUser(response.data.user);

    return response.data;
  };

  // Registration
  const register = async (userData) => {
    const response = await api.post(
      "/auth/register",
      userData
    );

    return response.data;
  };

  // Logout
  const logout = () => {
    sessionStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};


export const useAuth = () => {
  return useContext(AuthContext);
};