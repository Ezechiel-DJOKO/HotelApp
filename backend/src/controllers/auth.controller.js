const jwt = require('jsonwebtoken');
const Utilisateur = require('../model/User');
const sendEmail = require('../util/sendEmail');
const { successResponse, errorResponse } = require('../util/apiResponse');
const { notifyAdmins } = require('../util/notificationService');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '7d'
    });
};

exports.inscription = async (req, res, next) => {
    try {
        const { email, password, password_confirm, nom, prenom, phone } = req.body;
        
        if (password !== password_confirm) {
            return errorResponse(res, "Les mots de passe ne correspondent pas.", 400);
        }

        const cleanEmail = email.toLowerCase().trim();

        const existingEmail = await Utilisateur.findOne({ email: cleanEmail });
        if (existingEmail) {
            return errorResponse(res, "Cet email est déjà utilisé.", 400);
        }

        // Si c'est le TOUT PREMIER utilisateur, il devient Admin automatiquement
        const totalUsers = await Utilisateur.countDocuments();
        const isFirstUser = totalUsers === 0;

        const utilisateur = new Utilisateur({
            email: cleanEmail,
            password,
            nom,
            prenom,
            phone: phone || "",
            role: isFirstUser ? "admin" : "user",
            isAdmin: isFirstUser,
            isVerified: isFirstUser // L'admin n'a pas besoin d'OTP
        });

        const otp = utilisateur.generateOTP();
        await utilisateur.save();

        console.log(`✅ Utilisateur créé : ${utilisateur.email} (Role: ${utilisateur.role})`);

        // Envoi de l'email avec le code OTP (sans bloquer la réponse)
        if (!isFirstUser) {
            sendEmail({
                to: utilisateur.email,
                subject: 'Votre code de vérification - HotelBenin',
                text: `Bonjour ${utilisateur.prenom},\n\nVotre code de vérification est : ${otp}\n\nCe code est valable pendant 10 minutes.`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
                        <h2 style="color: #2563eb; text-align: center;">Vérification de votre compte HotelBenin</h2>
                        <p>Bonjour <strong>${utilisateur.prenom}</strong>,</p>
                        <p>Merci de vous être inscrit sur HotelBenin. Voici votre code de vérification :</p>
                        <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
                            <span style="font-size: 32px; font-weight: bold; color: #2563eb; letter-spacing: 6px;">${otp}</span>
                        </div>
                        <p style="color: #6b7280; font-size: 14px;">Ce code est valable pendant 10 minutes. Ne le partagez avec personne.</p>
                    </div>
                `
            }).catch(e => console.error("⚠️ Erreur lors de l'envoi de l'email d'inscription :", e.message));
        }

        // Réponse sécurisée SANS renvoyer l'OTP
        return successResponse(res, {
            utilisateurID: utilisateur._id,
            email: utilisateur.email,
            role: utilisateur.role
        }, isFirstUser ? 'Compte Administrateur créé avec succès.' : 'Inscription réussie. Veuillez vérifier vos emails.', 201);

    } catch (error) {
        next(error);
    }
};

exports.verificationOTP = async (req, res, next) => {
    try {
        const { email, otpCode } = req.body;
        const cleanEmail = email ? email.toLowerCase().trim() : '';
        const utilisateur = await Utilisateur.findOne({ email: cleanEmail });
        
        if (!utilisateur) {
            return errorResponse(res, "Utilisateur non trouvé", 404);
        }

        if (utilisateur.verifyOTP(otpCode)) {
            await utilisateur.save({ validateBeforeSave: false });

            // Notification aux administrateurs
            try {
                await notifyAdmins({
                    type: 'nouveau_client',
                    titre: '👤 Nouveau client inscrit',
                    message: `${utilisateur.prenom} ${utilisateur.nom} vient de vérifier son compte`,
                    icone: 'UserPlus',
                    couleur: 'blue',
                    lien: `/admin/clients/${utilisateur._id}`
                });
            } catch (notifErr) {
                console.error('⚠️ Erreur notification admin (non bloquant):', notifErr.message);
            }

            const token = generateToken(utilisateur._id);

            return successResponse(res, {
                utilisateur: {
                    _id: utilisateur._id,
                    id: utilisateur._id,
                    email: utilisateur.email,
                    nom: utilisateur.nom,
                    prenom: utilisateur.prenom,
                    phone: utilisateur.phone,
                    avatar: utilisateur.avatar,
                    role: utilisateur.role,
                    isVerified: utilisateur.isVerified,
                    nomComplet: utilisateur.nomComplet,
                },
                token
            }, "Compte vérifié avec succès");
        } else {
            return errorResponse(res, "Code OTP invalide ou expiré.", 400);
        }
    } catch (error) {
        next(error);
    }
};

exports.renvoieOTP = async (req, res, next) => {
    try {
        const { email } = req.body;
        const cleanEmail = email.toLowerCase().trim();
        const utilisateur = await Utilisateur.findOne({ email: cleanEmail });
        
        if (!utilisateur) {
            return errorResponse(res, "Utilisateur non trouvé", 404);
        }

        if (utilisateur.isVerified) {
            return errorResponse(res, "Ce compte est déjà vérifié.", 400);
        }

        const otp = utilisateur.generateOTP();
        await utilisateur.save({ validateBeforeSave: false });

        // Envoi sécurisé par email
        sendEmail({
            to: utilisateur.email,
            subject: 'Nouveau code de vérification - HotelBenin',
            text: `Bonjour ${utilisateur.prenom},\n\nVotre nouveau code est : ${otp}\n\nCe code est valable pendant 10 minutes.`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
                    <h2 style="color: #2563eb; text-align: center;">Nouveau code de vérification</h2>
                    <p>Bonjour <strong>${utilisateur.prenom}</strong>,</p>
                    <p>Vous avez demandé un nouveau code de vérification :</p>
                    <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
                        <span style="font-size: 32px; font-weight: bold; color: #2563eb; letter-spacing: 6px;">${otp}</span>
                    </div>
                    <p style="color: #6b7280; font-size: 14px;">Ce code est valable pendant 10 minutes.</p>
                </div>
            `
        }).catch(e => console.error("⚠️ Erreur renvoi OTP email :", e.message));

        return successResponse(res, {}, "Un nouveau code de vérification a été envoyé par email.");
    } catch (error) {
        next(error);
    }
};

exports.connexion = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const cleanEmail = email.toLowerCase().trim();

        const utilisateur = await Utilisateur.findOne({ email: cleanEmail }).select('+password');
        if (!utilisateur || !(await utilisateur.comparePassword(password))) {
            return errorResponse(res, "Email ou mot de passe incorrect.", 400);
        }

        // Si le compte n'est PAS encore vérifié
        if (!utilisateur.isVerified) {
            const otp = utilisateur.generateOTP();
            await utilisateur.save({ validateBeforeSave: false });

            sendEmail({
                to: utilisateur.email,
                subject: 'Votre code de vérification - HotelBenin',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
                        <h2 style="color: #2563eb; text-align: center;">Code de vérification</h2>
                        <p>Bonjour <strong>${utilisateur.prenom}</strong>,</p>
                        <p>Vous avez tenté de vous connecter mais votre compte n'est pas encore vérifié.</p>
                        <p>Voici votre code de vérification :</p>
                        <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
                            <span style="font-size: 32px; font-weight: bold; color: #2563eb; letter-spacing: 6px;">${otp}</span>
                        </div>
                    </div>
                `
            }).catch(e => console.error("⚠️ Erreur email OTP connexion :", e.message));

            return res.status(403).json({
                success: false,
                requireOtp: true,
                message: "Compte non vérifié. Un nouveau code vous a été envoyé par email.",
                email: utilisateur.email
            });
        }

        utilisateur.lastLogin = Date.now();
        await utilisateur.save({ validateBeforeSave: false });

        const token = generateToken(utilisateur._id);

        return successResponse(res, {
            utilisateur: {
                _id: utilisateur._id,
                id: utilisateur._id,
                email: utilisateur.email,
                nom: utilisateur.nom,
                prenom: utilisateur.prenom,
                phone: utilisateur.phone,
                avatar: utilisateur.avatar,
                role: utilisateur.role,
                isVerified: utilisateur.isVerified,
                nomComplet: utilisateur.nomComplet,
            },
            token
        }, "Connexion réussie.");
    } catch (error) {
        next(error);
    }
};

exports.forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;
        const cleanEmail = email.toLowerCase().trim();
        const utilisateur = await Utilisateur.findOne({ email: cleanEmail });
        
        if (!utilisateur) {
            return successResponse(res, {}, "Si cet email existe, un code de réinitialisation a été envoyé.");
        }

        const otp = utilisateur.generateResetOTP();
        await utilisateur.save({ validateBeforeSave: false });

        sendEmail({
            to: utilisateur.email,
            subject: 'Réinitialisation de votre mot de passe - HotelBenin',
            text: `Bonjour ${utilisateur.prenom},\n\nVotre code de réinitialisation est : ${otp}\n\nCe code est valable pendant 10 minutes.`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
                    <h2 style="color: #2563eb; text-align: center;">Réinitialisation de mot de passe</h2>
                    <p>Bonjour <strong>${utilisateur.prenom}</strong>,</p>
                    <p>Votre code de réinitialisation est :</p>
                    <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
                        <span style="font-size: 32px; font-weight: bold; color: #2563eb; letter-spacing: 6px;">${otp}</span>
                    </div>
                    <p style="color: #6b7280; font-size: 14px;">Ce code est valable pendant 10 minutes.</p>
                </div>
            `
        }).catch(e => console.error("⚠️ Erreur email reset password :", e.message));

        return successResponse(res, {
            email: cleanEmail
        }, "Code de réinitialisation envoyé par email.");
    } catch (error) {
        next(error);
    }
};

exports.resetPassword = async (req, res, next) => {
    try {
        const { email, otpCode, newPassword } = req.body;
        const cleanEmail = email ? email.toLowerCase().trim() : '';
        const utilisateur = await Utilisateur.findOne({ email: cleanEmail });
        
        if (!utilisateur) {
            return errorResponse(res, "Utilisateur non trouvé.", 404);
        }

        if (!utilisateur.verifyResetOTP(otpCode)) {
            return errorResponse(res, "Code invalide ou expiré.", 400);
        }

        utilisateur.password = newPassword;
        utilisateur.clearResetOTP();
        await utilisateur.save();
        
        return successResponse(res, {}, "Mot de passe réinitialisé avec succès.");
    } catch (error) {
        next(error);
    }
};

exports.changePassword = async (req, res, next) => {
    try {
        const { oldPassword, newPassword } = req.body;
        const utilisateur = await Utilisateur.findById(req.utilisateur._id).select('+password');
        
        if (!(await utilisateur.comparePassword(oldPassword))) {
            return errorResponse(res, "Ancien mot de passe incorrect", 400);
        }
        
        utilisateur.password = newPassword;
        await utilisateur.save();
        
        return successResponse(res, {}, 'Mot de passe changé avec succès');
    } catch (error) {
        next(error);
    }
};

exports.getMe = async (req, res, next) => {
    try {
        const utilisateur = await Utilisateur.findById(req.utilisateur._id);
        return successResponse(res, { utilisateur }, 'Profil récupéré');
    } catch (error) {
        next(error);
    }
};

exports.deconnexion = async (req, res) => {
    res.clearCookie('Authorization');
    return successResponse(res, {}, 'Déconnexion réussie');
};