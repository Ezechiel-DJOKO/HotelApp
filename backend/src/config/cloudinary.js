require('dotenv').config(); // <-- Charge le fichier .env
const cloudinary = require('cloudinary').v2;

if (process.env.CLOUDINARY_URL) {
    cloudinary.config();
} else {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
    });
}

const isCloudinaryConfigured = () => {
    return !!(
        process.env.CLOUDINARY_URL ||
        (process.env.CLOUDINARY_CLOUD_NAME &&
         process.env.CLOUDINARY_API_KEY &&
         process.env.CLOUDINARY_API_SECRET)
    );
};

module.exports = { cloudinary, isCloudinaryConfigured };