import { io, Socket } from "socket.io-client";
import Cookies from "js-cookie";

export const getSocketUrl = () => {
  if (process.env.NEXT_PUBLIC_SOCKET_URL) {
    return process.env.NEXT_PUBLIC_SOCKET_URL;
  }
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    return "https://hotelapp-benin.onrender.com";
  }
  return "http://localhost:5000";
};

let socket: Socket | null = null;

export const connectSocket = (token?: string): Socket => {
  const jwt =
    token ||
    Cookies.get("token") ||
    (typeof window !== "undefined" ? localStorage.getItem("token") : null);

  if (!socket) {
    const SOCKET_URL = getSocketUrl();
    socket = io(SOCKET_URL, {
      auth: { token: jwt },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socket.on("connect", () => {
      console.log("🔌 Socket connecté avec succès");
    });

    socket.on("connect_error", (error) => {
      console.warn("⚠️ Socket.IO info:", error.message);
    });
  }

  return socket;
};

export const getSocket = (): Socket | null => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};