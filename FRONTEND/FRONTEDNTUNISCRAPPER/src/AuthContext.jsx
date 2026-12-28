import { createContext, useContext, useState, useEffect } from "react";
import { logout as logoutApi, getMe } from "./Services/ApiUser";

//le gestionnaire d'état global de l'utilisateur connecté dans toute l'application.
const AuthContext = createContext();

const extractUserFromResponse = (payload) => {
  if (!payload) return null;
  //sa3at tabda fy base maktouba data wle user wle juste {...}
  return payload.user || payload.data || payload;
};

//props children (comosants enfant représante toute l'application)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    //meme aprés refraiche utilisateur reste connecté
    const savedUser = localStorage.getItem("user");

    if (!savedUser) return null;

    try {
      return JSON.parse(savedUser);
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        // Toujours recharger depuis le back au refresh en fait pas confaince du frontend
        const res = await getMe();
        const freshUser = extractUserFromResponse(res.data);
        const savedUser = localStorage.getItem("user");
        let parsedSavedUser = null;

        if (savedUser) {
          try {
            parsedSavedUser = JSON.parse(savedUser);
          } catch {
            localStorage.removeItem("user");
          }
        }

        //fusion des données
        const mergedUser =
          freshUser && parsedSavedUser
            ? { ...parsedSavedUser, ...freshUser }
            : freshUser || parsedSavedUser;

        setUser(mergedUser);
        // Mettre à jour le localStorage avec les données fraîches
        localStorage.setItem("user", JSON.stringify(mergedUser));
      } catch (e) {
        // Token expiré ou invalide toull déconnecter
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  //sauvegarder user token dans local et state react (react lele afficage immediat w local lel refresh)
  const login = (userData, token) => {
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("token", token);
    setUser(userData);
  };

  //invalide cookie token yamel logout
  const logout = async () => {
    try {
      await logoutApi();
    } catch (e) {
      console.warn("Erreur logout:", e);
    } finally {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
