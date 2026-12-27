import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { mergeAvatars } from "../api/avatars.js";
import { api, getAuthToken, setAuthToken, setExpiredHandler } from "../api/client.js";
import { loadSession, saveSession } from "../api/session.js";
import { useToast } from "./ToastContext.jsx";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const showToast = useToast();
  const [session, setSession] = useState(() => {
    const saved = loadSession();
    setAuthToken(saved?.token ?? null); // ready before the first page asks for data
    if (saved) mergeAvatars({ [saved.user._id]: saved.user.avatarUrl ?? "" });
    return saved;
  });

  const changeSession = useCallback((next) => {
    if (next) mergeAvatars({ [next.user._id]: next.user.avatarUrl ?? "" });
    setAuthToken(next?.token ?? null);
    saveSession(next);
    setSession(next);
  }, []);

  // My own details changed, but I am still logged in with the same token.
  const updateUser = useCallback((user) => changeSession({ token: getAuthToken(), user }), [changeSession]);

  const loginWithGoogle = useCallback(
    async (details) => {
      const { data } = await api.post("/auth/google", details);
      if (data.token) changeSession({ token: data.token, user: data.user });
      return data; // { needsUsername: true } for someone new
    },
    [changeSession]
  );

  useEffect(() => {
    setExpiredHandler(() => {
      changeSession(null);
      showToast("Your login has expired. Please log in again.");
    });
    // Trust the saved user straight away, but check the token in the background.
    // Only a 401 logs out (see client.js), so being offline does not.
    const saved = loadSession();
    if (saved) {
      api
        .get("/auth/me")
        // The answer also brings changes made on another device. Skip it if someone logged out meanwhile.
        .then(({ data }) => getAuthToken() === saved.token && updateUser(data.user))
        .catch(() => {});
    }

    // Logging in or out in one browser tab updates the others.
    const syncTabs = () => {
      const saved = loadSession();
      setAuthToken(saved?.token ?? null);
      setSession(saved);
    };
    window.addEventListener("storage", syncTabs);
    return () => window.removeEventListener("storage", syncTabs);
  }, [changeSession, updateUser, showToast]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      login: async (details) => changeSession((await api.post("/auth/login", details)).data),
      signup: async (details) => changeSession((await api.post("/auth/signup", details)).data),
      loginWithGoogle,
      updateUser,
      logout: () => changeSession(null),
    }),
    [session, changeSession, updateUser, loginWithGoogle]
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

// For actions guests can't do: returns true when logged in, otherwise opens the login page.
export function useRequireLogin() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(() => {
    if (!user) navigate("/login", { state: { from: pathname } });
    return Boolean(user);
  }, [user, navigate, pathname]);
}
