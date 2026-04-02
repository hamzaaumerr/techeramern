import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/apiClient";

const AuthContext = createContext(null);

function getTokenExpiry(token) {
  try {
    const decoded = JSON.parse(atob(token.split(".")[1]));
    return decoded.exp * 1000;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });

  const [roleMap, setRoleMap] = useState(() => {
    const stored = localStorage.getItem("roleMap");
    return stored ? JSON.parse(stored) : {};
  });

  const [loading, setLoading] = useState(true);

  const logout = () => {
    setToken(null);
    setUser(null);
    setRoleMap({});
  };

  useEffect(() => {
    let cancelled = false;

    async function syncUser() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.get("/users/me");
        if (cancelled) return;

        setUser(res.data);
        setRoleMap(res.data?.roleMap || {});
      } catch (err) {
        logout();
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    syncUser();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (token) localStorage.setItem("token", token);
    else localStorage.removeItem("token");

    if (user) localStorage.setItem("user", JSON.stringify(user));
    else localStorage.removeItem("user");

    if (roleMap) localStorage.setItem("roleMap", JSON.stringify(roleMap));
    else localStorage.removeItem("roleMap");
  }, [token, user, roleMap]);

  useEffect(() => {
    if (!token) return;

    const expiryTime = getTokenExpiry(token);
    if (!expiryTime) return;

    const timeout = expiryTime - Date.now();

    if (timeout <= 0) {
      logout();
      return;
    }

    const timerId = setTimeout(() => {
      logout();
    }, timeout);

    return () => clearTimeout(timerId);
  }, [token]);

  useEffect(() => {
    const handleLogout = () => logout();
    window.addEventListener("auth:logout", handleLogout);

    return () => {
      window.removeEventListener("auth:logout", handleLogout);
    };
  }, []);

  const login = (newToken, userData) => {
    setToken(newToken);
    setUser(userData);
    setRoleMap(userData?.roleMap || {});
  };

  const isAuthenticated = Boolean(token);

  if (loading) {
    return <div style={{ padding: 20 }}>Loading...</div>;
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        roleMap,
        isAuthenticated,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}