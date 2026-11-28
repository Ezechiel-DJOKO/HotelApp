const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
    if (!options.to) {
        console.error("❌ sendEmail: Destinataire manquant");
        return;
    }

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.error("❌ sendEmail: EMAIL_USER ou EMAIL_PASS manquant !");
        return;
    }

    // Port 2525 par défaut sur Render pour contourner le blocage du port 587
    const port = parseInt(process.env.EMAIL_PORT, 10) || 2525;

    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp-relay.brevo.com',
        port: port,
        secure: port === 465, // SSL si 465, sinon TLS/STARTTLS
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
        tls: {
            rejectUnauthorized: false
        },
        connectionTimeout: 15000,
        socketTimeout: 15000
    });

    const fromAddress = process.env.EMAIL_FROM || 'HotelBenin <djokotanguy@gmail.com>';

    const mailOptions = {
        from: fromAddress,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log(`✅ Email envoyé avec succès via Brevo (Port ${port}) à : ${options.to}`);
        return info;
    } catch (error) {
        console.error(`❌ Échec envoi email à ${options.to}:`, error.message);
        throw error;
    }
};

module.exports = sendEmail;