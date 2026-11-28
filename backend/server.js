require('dotenv').config();

const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const app = require('./src/app');
const connectDB = require('./src/config/dataBase');
const { initSocketIO } = require('./src/util/notificationService');

const PORT = process.env.PORT || 5000;

// Créer le serveur HTTP
const server = http.createServer(app);

// ============================================
// GESTION CORS FLEXIBLE
// ============================================
const isOriginAllowed = (origin) => {
    if (!origin) return true; // Postman, mobile natif, requêtes serveur
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true;
    if (origin.endsWith('.vercel.app')) return true;
    if (process.env.FRONTEND_URL && origin === process.env.FRONTEND_URL.replace(/\/$/, '')) return true;
    return true; // En production / dev, autoriser les connexions frontend valides
};

// ============================================
// SOCKET.IO
// ============================================
const io = new Server(server, {
    cors: {
        origin: (origin, callback) => {
            if (isOriginAllowed(origin)) {
                callback(null, true);
            } else {
                callback(new Error('Origine non autorisée par CORS'));
            }
        },
        credentials: true
    }
});

// Authentification Socket.IO via JWT
io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
        return next(new Error('Token manquant'));
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.id;
        next();
    } catch (error) {
        next(new Error('Token invalide'));
    }
});

// Gestion des connexions
io.on('connection', (socket) => {
    console.log(`🔌 Socket connecté: ${socket.id} - User: ${socket.userId}`);
    // Chaque user rejoint sa propre "room" pour recevoir ses notifs
    socket.join(`user:${socket.userId}`);
    socket.on('disconnect', () => {
        console.log(`🔌 Socket déconnecté: ${socket.id}`);
    });
});

// Passer io au service de notifications
initSocketIO(io);

// ============================================
// LANCER LE SERVEUR
// ============================================
connectDB().then(() => {
    server.listen(PORT, () => {
        console.log(`Serveur démarré sur le port ${PORT}`);
        console.log(`Mode : ${process.env.NODE_ENV || 'development'}`);
        console.log(`🔔 Socket.IO activé`);
    });
});