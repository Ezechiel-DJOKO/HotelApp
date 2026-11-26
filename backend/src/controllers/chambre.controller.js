const Chambre = require('../model/Chambre');
const Hotel = require('../model/Hotel');
const Reservation = require('../model/Reservations');
const { successResponse, errorResponse } = require('../util/apiResponse');

// Helper pour extraire l'URL réelle de l'image (Cloudinary ou local)
const extractImageUrl = (file) => {
    if (file.path && file.path.startsWith('http')) return file.path;
    if (file.secure_url) return file.secure_url;
    if (file.filename) return `/api/uploads/${file.filename}`;
    return null;
};

exports.getChambres = async (req, res, next) => {
    try {
        const chambres = await Chambre.find({ hotel: req.params.hotelId });
        successResponse(res, { chambres }, 'Chambres récupérées');
    } catch (error) { 
        next(error); 
    }
};

exports.checkDisponibilite = async (req, res, next) => {
    try {
        const { dateArrivee, dateDepart } = req.query;
        if (!dateArrivee || !dateDepart) {
            return errorResponse(res, 'Dates requises (dateArrivee, dateDepart)', 400);
        }
        const arrivee = new Date(dateArrivee);
        const depart = new Date(dateDepart);
        if (arrivee >= depart) return errorResponse(res, 'dateDepart doit être après dateArrivee', 400);
        const chambres = await Chambre.find({ hotel: req.params.hotelId, estDisponible: true });
        const disponibles = [];
        for (const chambre of chambres) {
            const reservationsCount = await Reservation.countDocuments({
                chambre: chambre._id,
                statut: { $nin: ['annulee'] },
                $or: [
                    { dateArrivee: { $lte: arrivee }, dateDepart: { $gte: arrivee } },
                    { dateArrivee: { $lte: depart }, dateDepart: { $gte: depart } },
                    { dateArrivee: { $gte: arrivee }, dateDepart: { $lte: depart } }
                ]
            });
            const placesRestantes = chambre.quantiteTotale - reservationsCount;
            if (placesRestantes > 0) {
                disponibles.push({
                    ...chambre.toObject(),
                    placesRestantes
                });
            }
        }
        successResponse(res, { chambres: disponibles, count: disponibles.length }, 'Disponibilité vérifiée');
    } catch (error) { 
        next(error); 
    }
};

exports.createChambre = async (req, res, next) => {
    try {
        const hotel = await Hotel.findById(req.params.hotelId);
        if (!hotel) return errorResponse(res, 'Hôtel non trouvé', 404);
        if (hotel.proprietaire.toString() !== req.utilisateur._id.toString() && req.utilisateur.role !== 'admin') {
            return errorResponse(res, 'Non autorisé', 403);
        }
        req.body.hotel = req.params.hotelId;

        // ✅ Images : extraction Cloudinary ou Local
        if (req.files && req.files.length > 0) {
            req.body.images = req.files.map(extractImageUrl).filter(Boolean);
        }

        // Convertir types
        if (req.body.prixParNuit) req.body.prixParNuit = parseFloat(req.body.prixParNuit);
        if (req.body.maxPersonnes) req.body.maxPersonnes = parseInt(req.body.maxPersonnes, 10);
        if (req.body.superficie) req.body.superficie = parseFloat(req.body.superficie);
        if (req.body.quantiteTotale) req.body.quantiteTotale = parseInt(req.body.quantiteTotale, 10);
        if (req.body.quantiteDisponible !== undefined) req.body.quantiteDisponible = parseInt(req.body.quantiteDisponible, 10);

        console.log("🛏️ Data chambre:", req.body);
        const chambre = await Chambre.create(req.body);
        successResponse(res, { chambre }, 'Chambre créée avec succès', 201);
    } catch (error) {
        console.error("❌ Erreur createChambre:", error);
        next(error);
    }
};

exports.updateChambre = async (req, res, next) => {
    try {
        console.log("📥 Update chambre - Body:", req.body);
        console.log("📥 Update chambre - Files:", req.files?.length || 0);

        let chambre = await Chambre.findById(req.params.id);
        if (!chambre) return errorResponse(res, 'Chambre non trouvée', 404);
        const hotel = await Hotel.findById(chambre.hotel);
        if (hotel.proprietaire.toString() !== req.utilisateur._id.toString() && req.utilisateur.role !== 'admin') {
            return errorResponse(res, 'Non autorisé', 403);
        }

        // ============ GESTION DES IMAGES ============
        let finalImages = [];

        if (req.body.existingImages !== undefined) {
            try {
                const parsed = typeof req.body.existingImages === 'string' 
                    ? JSON.parse(req.body.existingImages)
                    : req.body.existingImages;
                finalImages = Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                finalImages = [];
            }
        } else {
            finalImages = [...(chambre.images || [])];
        }

        // Ajouter les nouvelles images Cloudinary / Local
        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                const url = extractImageUrl(file);
                if (url) {
                    finalImages.push(url);
                }
            }
        }

        // ============ PRÉPARER DATA ============
        const updateData = {};
        const simpleFields = ['nom', 'type', 'description', 'devise', 'typeLit'];
        simpleFields.forEach(field => {
            if (req.body[field] !== undefined && req.body[field] !== '') {
                updateData[field] = req.body[field];
            }
        });

        // Nombres
        if (req.body.prixParNuit) updateData.prixParNuit = parseFloat(req.body.prixParNuit);
        if (req.body.maxPersonnes) updateData.maxPersonnes = parseInt(req.body.maxPersonnes, 10);
        if (req.body.superficie) updateData.superficie = parseFloat(req.body.superficie);
        if (req.body.quantiteTotale) updateData.quantiteTotale = parseInt(req.body.quantiteTotale, 10);
        if (req.body.quantiteDisponible !== undefined) {
            updateData.quantiteDisponible = parseInt(req.body.quantiteDisponible, 10);
        }

        // Images mises à jour
        updateData.images = finalImages;

        console.log("📝 Update data chambre:", updateData);
        chambre = await Chambre.findByIdAndUpdate(
            req.params.id, 
            updateData, 
            { new: true, runValidators: true }
        );
        console.log("✅ Chambre mise à jour avec nouvelles images :", chambre.images);
        successResponse(res, { chambre }, 'Chambre mise à jour avec succès');
    } catch (error) {
        console.error("❌ Erreur updateChambre:", error);
        next(error);
    }
};

exports.deleteChambre = async (req, res, next) => {
    try {
        const chambre = await Chambre.findById(req.params.id);
        if (!chambre) return errorResponse(res, 'Chambre non trouvée', 404);
        const hotel = await Hotel.findById(chambre.hotel);
        if (hotel.proprietaire.toString() !== req.utilisateur._id.toString() && req.utilisateur.role !== 'admin') {
            return errorResponse(res, 'Non autorisé', 403);
        }
        await chambre.deleteOne();
        successResponse(res, {}, 'Chambre supprimée');
    } catch (error) { 
        next(error); 
    }
};