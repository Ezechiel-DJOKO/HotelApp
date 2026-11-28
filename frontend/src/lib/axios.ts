import axios from "axios";
import Cookies from "js-cookie";

// 🚀 Détection intelligente automatique :
// 1. Si la variable d'environnement existe, on la prend
// 2. Si on est en ligne (sur Vercel ou téléphone), on cible Render
// 3. Si on est sur localhost, on cible le port 5000 local
export const getApiUrl = () => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    return "https://hotelapp-benin.onrender.com/api";
  }
  return "http://localhost:5000/api";
};

const API_URL = getApiUrl();

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000, // 30s (laisse le temps à Render de se réveiller au premier démarrage)
  withCredentials: true,
});

// Ajoute automatiquement le token JWT à chaque requête
api.interceptors.request.use(
  (config) => {
    // Met à jour dynamiquement l'URL si besoin
    config.baseURL = getApiUrl();

    const token =
      Cookies.get("token") ||
      (typeof window !== "undefined" ? localStorage.getItem("token") : null);

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Gère les erreurs globales sans faire planter l'application
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (!error.response) {
      const currentUrl = getApiUrl();
      const isRender = currentUrl.includes("onrender.com");
      const networkMessage = isRender
        ? "Le serveur est en train de se réveiller (délai Render 30s)... Veuillez réactualiser dans un instant."
        : "Impossible de joindre le serveur local. Vérifiez que le backend tourne sur le port 5000.";

      console.warn("⚠️ [Axios Network Error]:", error.message);
      return Promise.reject(new Error(networkMessage));
    }

    const status = error.response.status;
    const message =
      error.response.data?.message ||
      error.response.data?.error ||
      "Une erreur est survenue";

    // Si le token est expiré ou invalide (401)
    if (status === 401) {
      Cookies.remove("token");
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        const currentPath = window.location.pathname;
        if (!currentPath.startsWith("/auth") && currentPath !== "/") {
          window.location.href = "/auth/login";
        }
      }
    }

    return Promise.reject(new Error(message));
  }
);

export default api;