const AppelOffre = require("../models/AppelOffreModel");
const {
  fetchAppelsOffres,
  fetchConsultations,
} = require("../services/tunepsService");
const {
  mapAppelOffre,
  mapConsultation,
  validateMappedData,
} = require("../services/tunepsMapper");

// Helper  sépare les champs classification des champs AO
function splitData(data) {
  const {
    secteur,
    sous_secteur,
    confiance,
    score_class,
    date_class,
    correction_manuelle,
    ...dataSansClassification
  } = data;
  return dataSansClassification;
}

// Champs par défaut à la création uniquement
const defaultClassification = {
  secteur: null,
  sous_secteur: null,
  confiance: null,
  score_class: null,
  langue: "fr",
  correction_manuelle: false,
};

//but importer AO vers mongodb
exports.importAppelsOffres = async (req, res) => {
  try {
    const limit = parseInt(req.body.limit) || 100;
    const offset = parseInt(req.body.offset) || 0; //point depart pagination

    console.log(
      `Début import appels d'offres (limit: ${limit}, offset: ${offset})`,
    );

    //recuperation donnes brutes tuneps
    const rawData = await fetchAppelsOffres(limit, offset);
    //verifie donne vides
    if (!rawData || rawData.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Aucun appel d'offre à importer",
        stats: { récupérés: 0, nouveaux: 0, mises_à_jour: 0, erreurs: 0 },
      });
    }

    //tableaux validation contient donne correct ou donne invalides
    const validData = [];
    const errors = [];

    for (const item of rawData) {
      try {
        const mappedData = mapAppelOffre(item);
        if (validateMappedData(mappedData)) {
          validData.push(mappedData);
        } else {
          errors.push({ référence: item.bidNo, raison: "Données invalides" });
        }
      } catch (error) {
        errors.push({ référence: item.bidNo, raison: error.message });
      }
    }

    let nouveaux = 0;
    let mises_à_jour = 0;

    for (const data of validData) {
      try {
        const result = await AppelOffre.updateOne(
          { référence: data.référence },
          {
            //  Met à jour les infos de l'AO (titre, dates, promoteur...)
            $set: splitData(data),
            //  Met les champs classification UNIQUEMENT à la création
            $setOnInsert: defaultClassification,
          },
          { upsert: true },
        );

        if (result.upsertedCount > 0) nouveaux++;
        else if (result.modifiedCount > 0) mises_à_jour++;
      } catch (error) {
        errors.push({ référence: data.référence, raison: error.message });
      }
    }

    console.log(
      `Import terminé: ${nouveaux} nouveaux, ${mises_à_jour} mis à jour, ${errors.length} erreurs`,
    );

    res.status(200).json({
      success: true,
      message: "Import des appels d'offres terminé",
      stats: {
        récupérés: rawData.length,
        nouveaux,
        mises_à_jour,
        erreurs: errors.length,
      },
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Erreur import appels d'offres:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'import des appels d'offres",
      error: error.message,
    });
  }
};

exports.importConsultations = async (req, res) => {
  try {
    const limit = parseInt(req.body.limit) || 100;
    const offset = parseInt(req.body.offset) || 0;

    console.log(
      `Début import consultations (limit: ${limit}, offset: ${offset})`,
    );

    const rawData = await fetchConsultations(limit, offset);

    if (!rawData || rawData.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Aucune consultation à importer",
        stats: { récupérés: 0, nouveaux: 0, mises_à_jour: 0, erreurs: 0 },
      });
    }

    const validData = [];
    const errors = [];

    for (const item of rawData) {
      try {
        const mappedData = mapConsultation(item);
        if (validateMappedData(mappedData)) {
          validData.push(mappedData);
        } else {
          errors.push({ référence: item.shopNo, raison: "Données invalides" });
        }
      } catch (error) {
        errors.push({ référence: item.shopNo, raison: error.message });
      }
    }

    let nouveaux = 0;
    let mises_à_jour = 0;

    for (const data of validData) {
      try {
        const result = await AppelOffre.updateOne(
          { référence: data.référence },
          {
            //  Met à jour les infos de l'AO (titre, dates, promoteur...)
            $set: splitData(data),
            //  Met les champs classification UNIQUEMENT à la création
            $setOnInsert: defaultClassification,
          },
          { upsert: true },
        );

        if (result.upsertedCount > 0) nouveaux++;
        else if (result.modifiedCount > 0) mises_à_jour++;
      } catch (error) {
        errors.push({ référence: data.référence, raison: error.message });
      }
    }

    console.log(
      `Import terminé: ${nouveaux} nouveaux, ${mises_à_jour} mis à jour, ${errors.length} erreurs`,
    );

    res.status(200).json({
      success: true,
      message: "Import des consultations terminé",
      stats: {
        récupérés: rawData.length,
        nouveaux,
        mises_à_jour,
        erreurs: errors.length,
      },
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Erreur import consultations:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'import des consultations",
      error: error.message,
    });
  }
};

//a la fois AO et consultations
exports.importAll = async (req, res) => {
  try {
    const limit = parseInt(req.body.limit) || 100;
    const offset = parseInt(req.body.offset) || 0;

    console.log(`Début import complet (limit: ${limit}, offset: ${offset})`);

    const [rawAppels, rawConsultations] = await Promise.all([
      fetchAppelsOffres(limit, offset),
      fetchConsultations(limit, offset),
    ]);

    //pour separation AO et consultation
    const stats = {
      appels: { récupérés: 0, nouveaux: 0, mises_à_jour: 0, erreurs: 0 },
      consultations: { récupérés: 0, nouveaux: 0, mises_à_jour: 0, erreurs: 0 },
    };

    const allErrors = [];

    // Appels d'offres
    stats.appels.récupérés = rawAppels.length;
    for (const item of rawAppels) {
      try {
        const mappedData = mapAppelOffre(item);
        if (validateMappedData(mappedData)) {
          const result = await AppelOffre.updateOne(
            { référence: mappedData.référence },
            {
              $set: splitData(mappedData),
              $setOnInsert: defaultClassification,
            },
            { upsert: true },
          );
          if (result.upsertedCount > 0) stats.appels.nouveaux++;
          else if (result.modifiedCount > 0) stats.appels.mises_à_jour++;
        } else {
          stats.appels.erreurs++;
        }
      } catch (error) {
        stats.appels.erreurs++;
        allErrors.push({
          type: "appel",
          référence: item.bidNo,
          raison: error.message,
        });
      }
    }

    // Consultations
    stats.consultations.récupérés = rawConsultations.length;
    for (const item of rawConsultations) {
      try {
        const mappedData = mapConsultation(item);
        if (validateMappedData(mappedData)) {
          const result = await AppelOffre.updateOne(
            { référence: mappedData.référence },
            {
              $set: splitData(mappedData),
              $setOnInsert: defaultClassification,
            },
            { upsert: true },
          );
          if (result.upsertedCount > 0) stats.consultations.nouveaux++;
          else if (result.modifiedCount > 0) stats.consultations.mises_à_jour++;
        } else {
          stats.consultations.erreurs++;
        }
      } catch (error) {
        stats.consultations.erreurs++;
        allErrors.push({
          type: "consultation",
          référence: item.shopNo,
          raison: error.message,
        });
      }
    }

    console.log("Import complet terminé:", stats);

    res.status(200).json({
      success: true,
      message: "Import complet terminé",
      stats,
      total: {
        récupérés: stats.appels.récupérés + stats.consultations.récupérés,
        nouveaux: stats.appels.nouveaux + stats.consultations.nouveaux,
        mises_à_jour:
          stats.appels.mises_à_jour + stats.consultations.mises_à_jour,
        erreurs: stats.appels.erreurs + stats.consultations.erreurs,
      },
      errors: allErrors.length > 0 ? allErrors : undefined,
    });
  } catch (error) {
    console.error("Erreur import complet:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'import complet",
      error: error.message,
    });
  }
};

//afficher tout offres (pagination+filtres+tri)
exports.getAllOffres = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.type) filter.Avis = req.query.type;
    if (req.query.secteur) filter.secteur = req.query.secteur;
    if (req.query.promoteur)
      //recherche flexible exemple tu ecrit soci repond societe tunisienne
      filter.promoteur = new RegExp(req.query.promoteur, "i");

    const [offres, total] = await Promise.all([
      AppelOffre.find(filter)
        .sort({ dateDePublication: -1 }) //plus recent d'aboard
        .skip(skip)
        .limit(limit)
        .lean(), //rrtour du objet js simple
      AppelOffre.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: offres,
      //response pagination calcule nb pages totales
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Erreur", error: error.message });
  }
};

//recuperer ao specifique
exports.getOffreById = async (req, res) => {
  try {
    const offre = await AppelOffre.findById(req.params.id);
    if (!offre)
      return res
        .status(404)
        .json({ success: false, message: "Offre non trouvée" });
    res.json({ success: true, data: offre });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Erreur", error: error.message });
  }
};

//afficher statique globale
exports.getStats = async (req, res) => {
  try {
    const [totalAppels, totalConsultations, total] = await Promise.all([
      AppelOffre.countDocuments({ Avis: "Appel d'offre" }),
      AppelOffre.countDocuments({ Avis: "avis consultation" }),
      AppelOffre.countDocuments(),
    ]);

    const dernierImport = await AppelOffre.findOne()
      .sort({ createdAt: -1 })
      .select("createdAt");

    res.json({
      success: true,
      stats: {
        total,
        appels_offres: totalAppels,
        consultations: totalConsultations,
        dernier_import: dernierImport?.createdAt || null,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Erreur", error: error.message });
  }
};
