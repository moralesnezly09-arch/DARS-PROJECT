import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DARK_COLORS, LIGHT_COLORS } from "../theme";
import api, { initApiOrigin, setUnauthorizedHandler } from "../api";

const AuthContext = createContext();

const AUTH_STORAGE_KEYS = ["dars_user", "dars_token"];

async function clearAuthStorage() {
  await Promise.all(
    AUTH_STORAGE_KEYS.map((key) =>
      AsyncStorage.removeItem(key).catch(() => {})
    )
  );
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState("light");
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuthStorage().finally(() => setUser(null));
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const hydrate = async () => {
      try {
        await initApiOrigin();
        const [savedUser, savedToken, savedTheme] = await Promise.all([
          AsyncStorage.getItem("dars_user").catch(() => null),
          AsyncStorage.getItem("dars_token").catch(() => null),
          AsyncStorage.getItem("dars_theme").catch(() => null),
        ]);

        if (savedTheme === "dark" || savedTheme === "light") {
          setTheme(savedTheme);
        }

        if (savedUser && savedToken) {
          const parsed = JSON.parse(savedUser);
          if (parsed && parsed.role) {
            setUser(parsed);
            api
              .get("/users/profile")
              .then((res) => {
                if (res.data && res.data.role) {
                  setUser(res.data);
                  AsyncStorage.setItem("dars_user", JSON.stringify(res.data)).catch(() => {});
                }
              })
              .catch(() => {});
          } else {
            await clearAuthStorage();
          }
        }
      } catch {
        await clearAuthStorage();
      } finally {
        setBootstrapped(true);
      }
    };

    hydrate().catch(() => {
      setBootstrapped(true);
    });
  }, []);

  const login = async (userData, token) => {
    await AsyncStorage.setItem("dars_token", token);
    await AsyncStorage.setItem("dars_user", JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    await clearAuthStorage();
    setUser(null);
  };

  const updateUser = async (updatedFields) => {
    setUser((prev) => {
      if (!prev) return null;
      const merged = { ...prev, ...updatedFields };
      AsyncStorage.setItem("dars_user", JSON.stringify(merged)).catch(() => {});
      return merged;
    });
  };

  const toggleTheme = async () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    await AsyncStorage.setItem("dars_theme", next);
  };

  const colors = theme === "dark" ? DARK_COLORS : LIGHT_COLORS;

  return (
    <AuthContext.Provider
      value={{
        user,
        theme,
        colors,
        bootstrapped,
        login,
        logout,
        updateUser,
        toggleTheme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useApp() {
  return useContext(AuthContext);
}
