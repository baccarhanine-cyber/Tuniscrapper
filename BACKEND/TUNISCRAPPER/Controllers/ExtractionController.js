const ExtractionModel = require("../models/ExtractionModel");
const SourceWebModel = require("../models/SourceWebModel");
const AppelOffreModel = require("../models/AppelOffreModel");
const { extraireOffres } = require("../services/ScrappingService");
const NotificationService = require("../services/NotificationService");
const User = require("../models/UserModel");

//  Helper : notifier tous les employés actifs
async function notifierTousLesEmployes(type, message) {
  try {
    const employes = await User.find({ role: "employé" }, "_id");
    await Promise.all(
      employes.map((emp) =>
        NotificationService.createNotification(emp._id, type, message),
      ),
    );
  } catch (e) {
    console.error("[Notif broadcast extraction]", e.message);
  }
}

// POST /api/extractions/lancer
module.exports.lancerExtraction = async (req, res) => {
  try {
    const source = await SourceWebModel.findById(req.body.sourceWebId);
    if (!source || !source.isActive) {
      return res
        .status(400)
        .json({ message: "Source web introuvable ou inactive" });
    }

    const extraction = await ExtractionModel.create({
      sourceWebId: source._id,
      statut: "EN_COURS",
      datedebut: new Date(),
    });

    let resultats;
    try {
      resultats = await extraireOffres(extraction._id);
    } catch (scrapeErr) {
      await ExtractionModel.findOneAndUpdate(
        { _id: extraction._id, statut: "EN_COURS" },
        { statut: "ERREUR", datefin: new Date(), logErreur: scrapeErr.message },
      );
      return res.status(502).json({
        message: "Erreur scraping",
        extractionId: extraction._id,
        error: scrapeErr.message,
      });
    }

    const extractionFinie = await ExtractionModel.findOneAndUpdate(
      { _id: extraction._id, statut: "EN_COURS" },
      {
        statut: "TERMINEE",
        datefin: new Date(),
        nbArticlesExtraits: resultats.total,
        nbNouveaux: resultats.nouveaux ?? null,
        nbExistants: resultats.existants ?? null,
      },
      { new: true },
    ).populate("sourceWebId", "nomSite UrlBase");

    if (!extractionFinie) {
      const docArrete = await ExtractionModel.findById(extraction._id).populate(
        "sourceWebId",
        "nomSite UrlBase",
      );
      return res.status(200).json({
        message: "Extraction arrêtée manuellement",
        extraction: docArrete,
        stats: resultats,
      });
    }

    //  Notification  tous les employés actifs
    const nouveaux = resultats.nouveaux ?? resultats.total ?? 0;
    await notifierTousLesEmployes(
      "extraction",
      `Nouvelle extraction terminée  : ${nouveaux} nouvelle(s) offre(s) disponible(s)`,
    );

    res.status(200).json({
      message: "Extraction terminée",
      extraction: extractionFinie,
      stats: resultats,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// POST /api/extractions/:id/arreter
module.exports.arreterExtraction = async (req, res) => {
  try {
    const id = req.params.id.replace(/^:/, "");
    const extraction = await ExtractionModel.findByIdAndUpdate(
      id,
      { statut: "ARRETEE", datefin: new Date() },
      { new: true },
    );
    if (!extraction)
      return res.status(404).json({ message: "Extraction introuvable" });

    res.json({ message: "Extraction arrêtée", extraction });
  } catch (error) {
    res.status(500).json({ message: "Erreur", error: error.message });
  }
};

// GET /api/extractions
module.exports.getHistorique = async (req, res) => {
  try {
    const extractions = await ExtractionModel.find()
      .populate("sourceWebId", "nomSite UrlBase")
      .sort({ datedebut: -1 });
    res.json({ count: extractions.length, extractions });
  } catch (error) {
    res.status(500).json({ message: "Erreur", error: error.message });
  }
};

// GET /api/extractions/:id/offres
//voire toutes ao generer par une extractions
module.exports.getOffresExtraction = async (req, res) => {
  try {
    const offres = await AppelOffreModel.find({ extractionId: req.params.id });
    res.json({ offresCount: offres.length, offres });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Erreur récupération offres", error: err.message });
  }
};
