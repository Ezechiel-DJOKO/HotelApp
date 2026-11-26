import axios from "axios";
import Cookies from "js-cookie";

// Détection automatique : local par défaut en dev, Render en fallback
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000, // 15 secondes max
  withCredentials: true,
});

// Ajoute automatiquement le token JWT à chaque requête
api.interceptors.request.use(
  (config) => {
    // Récupération token depuis Cookie ou LocalStorage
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
    // 1. Cas où le serveur ne répond pas (coupé, hors ligne ou Render en veille)
    if (!error.response) {
      const isRender = API_URL.includes("onrender.com");
      const networkMessage = isRender
        ? "Le serveur se réveille (veuillez patienter 30s)..."
        : "Impossible de joindre le serveur local. Vérifiez que le backend tourne sur le port 5000.";

      console.warn("⚠️ [Axios Network Error]:", error.message);
      return Promise.reject(new Error(networkMessage));
    }

    const status = error.response.status;
    const message =
      error.response.data?.message ||
      error.response.data?.error ||
      "Une erreur est survenue";

    // 2. Si le token est expiré ou invalide (401) -> Nettoyage et redirection propre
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