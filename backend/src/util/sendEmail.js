const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
    if (!options.to) {
        console.error("❌ sendEmail: Destinataire manquant");
        return;
    }

    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT, 10) || 587,
        secure: parseInt(process.env.EMAIL_PORT, 10) === 465,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
        tls: {
            rejectUnauthorized: false
        },
        connectionTimeout: 8000,
        socketTimeout: 8000
    });

    const mailOptions = {
        from: process.env.EMAIL_FROM || `HotelBenin <${process.env.EMAIL_USER}>`,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log(`✅ Email envoyé avec succès à : ${options.to}`);
        return info;
    } catch (error) {
        console.error(`❌ Échec envoi email à ${options.to}:`, error.message);
    }
};

module.exports = sendEmail;