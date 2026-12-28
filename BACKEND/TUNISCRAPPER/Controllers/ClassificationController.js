const axios = require("axios");
const AppelOffre = require("../models/AppelOffreModel");
const NotificationService = require("../services/NotificationService");
const User = require("../models/UserModel");

const FLASK_URL = process.env.FLASK_URL || "http://localhost:5001";

// Helper appel Flask
async function appelFlask(method, endpoint, data = null) {
  try {
    const response = await axios({
      method,
      url: `${FLASK_URL}${endpoint}`,
      headers: { "Content-Type": "application/json" },
      ...(data && { data }),
      timeout: 120000,
    });
    return { success: true, data: response.data };
  } catch (err) {
    const message = err.response?.data?.error || err.message;
    return { success: false, error: message };
  }
}

// Helper : notifier TOUS les employés actifs
async function notifierTousLesEmployes(type, message) {
  try {
    const employes = await User.find({ role: "employé" }, "_id");
    await Promise.all(
      employes.map((emp) =>
        NotificationService.createNotification(emp._id, type, message),
      ),
    );
  } catch (e) {
    console.error("[Notif broadcast classification]", e.message);
  }
}

// 1. Classifier un AO par son ID POST /classification/classifier/:id
exports.classifierParId = async (req, res) => {
  const { id } = req.params;
  const result = await appelFlask("POST", `/api/classifier/${id}`);
  if (!result.success) {
    return res.status(500).json({ error: result.error });
  }

  // Notification  tous les employés
  await notifierTousLesEmployes(
    "classification",
    `Un appel d'offre vient d'être classifié et est disponible`,
  );

  res.json(result.data);
};

// 2. Classifier un texte libre  POST /classification/classifier
exports.classifierTexte = async (req, res) => {
  const { texte } = req.body;
  if (!texte) return res.status(400).json({ error: "texte requis" });

  const result = await appelFlask("POST", "/api/classifier", { texte });
  if (!result.success) return res.status(500).json({ error: result.error });

  res.json(result.data);
};

// 3. Corriger manuellement PUT /classification/corriger/:id
exports.corrigerClassification = async (req, res) => {
  const { id } = req.params;
  const { secteur, sous_secteur, secteurs, titre, autre_titre } = req.body;

  if (!secteur) return res.status(400).json({ error: "secteur requis" });

  const result = await appelFlask("PUT", `/api/corriger/${id}`, {
    secteur,
    sous_secteur: sous_secteur || "",
    secteurs: secteurs || [{ secteur, sous_secteur: sous_secteur || "" }],
    titre: titre || "",
    autre_titre: autre_titre || "",
  });

  if (!result.success) return res.status(500).json({ error: result.error });
  await AppelOffre.findByIdAndUpdate(id, {
    secteur,
    sous_secteur,
    secteurs,
    titre,
    autre_titre,
  });

  res.json(result.data);
};

// 4. Récupérer liste secteurs  GET /classification/secteurs
exports.getSecteurs = async (req, res) => {
  const result = await appelFlask("GET", "/api/secteurs");
  if (!result.success) return res.status(500).json({ error: result.error });
  res.json(result.data);
};

// 5. Classifier en batch POST /classification/batch
exports.classifierBatch = async (req, res) => {
  const { limite = 200 } = req.body;
  try {
    const response = await axios({
      method: "POST",
      url: `${FLASK_URL}/api/classifier/batch`,
      headers: { "Content-Type": "application/json" },
      data: { limite },
      timeout: 300000,
    });

    // Notification  tous les employés
    const nb =
      response.data?.classifies ??
      response.data?.total ??
      response.data?.count ??
      response.data?.nb_classifies ??
      limite;
    await notifierTousLesEmployes(
      "classification",
      `Classification terminée ${nb} appels d'offres classifiés et disponibles`,
    );

    res.json(response.data);
  } catch (err) {
    const message = err.response?.data?.error || err.message;
    res.status(500).json({ error: message });
  }
};

// 6. Health check Flask  GET /classification/health
exports.health = async (req, res) => {
  const result = await appelFlask("GET", "/api/health");
  if (!result.success) {
    return res
      .status(503)
      .json({ status: "Flask API non disponible", error: result.error });
  }
  res.json(result.data);
};

// 7. Valider un AO  PUT /classification/valider/:id
exports.validerAO = async (req, res) => {
  try {
    const { id } = req.params;
    const ao = await AppelOffre.findByIdAndUpdate(
      id,
      { statut_validation: "validé", date_validation: new Date() },
      { new: true },
    );
    if (!ao) return res.status(404).json({ error: "AO non trouvé" });

    res.json({ success: true, statut_validation: "validé", ao_id: id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 8. Supprimer un AO DELETE /classification/supprimer/:id
exports.supprimerAO = async (req, res) => {
  try {
    const { id } = req.params;
    await AppelOffre.findByIdAndDelete(id);
    res.json({ success: true, ao_id: id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 9. Get AOs classifiés  GET /classification/classes
exports.getAOsClasses = async (req, res) => {
  try {
    const aos = await AppelOffre.find(
      { secteur: { $exists: true, $ne: null } },
      { description: 0 },
    ).sort({ date_class: -1 });
    res.json(aos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 10. Supprimer une liste d'AOs DELETE /classification/supprimer-ids
exports.supprimerParIds = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !ids.length)
      return res.status(400).json({ error: "ids requis" });
    const result = await AppelOffre.deleteMany({ _id: { $in: ids } });
    res.json({ success: true, count: result.deletedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
