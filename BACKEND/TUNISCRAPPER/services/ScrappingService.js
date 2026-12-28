const axios = require("axios");
const AppelOffre = require("../models/AppelOffreModel");
const ExtractionModel = require("../models/ExtractionModel");

const BASE_URL = "http://localhost:5000";

//  Helper : vérifie si l'extraction a été arrêtée
async function estArretee(extractionId) {
  const doc = await ExtractionModel.findById(extractionId, "statut");
  return doc?.statut === "ARRETEE";
}

async function extraireOffres(extractionId) {
  try {
    //  Vérifier avant appels  appels si pas arrêtée
    if (await estArretee(extractionId)) {
      console.log("Extraction arrêtée avant appels d'offres");
      //kan arreter yraga3 faragh
      return { total: 0, nouveaux: 0, appels: 0, consultations: 0 };
    }

    // Appel 1 : appels d'offres
    const appelRes = await axios.post(`${BASE_URL}/api/tuneps/import/appels`, {
      limit: 100,
      offset: 0,
    });

    //  Vérifier entre les 2 appels
    if (await estArretee(extractionId)) {
      console.log("Extraction arrêtée après appels d'offres");
      const statsAppels = appelRes.data.stats;
      return {
        total: statsAppels?.récupérés || 0,
        nouveaux: statsAppels?.nouveaux || 0,
        appels: statsAppels?.récupérés || 0,
        consultations: 0,
      };
    }

    // Appel 2 : consultations
    const consultRes = await axios.post(
      `${BASE_URL}/api/tuneps/import/consultations`,
      {
        limit: 100,
        offset: 0,
      },
    );

    const statsAppels = appelRes.data.stats;
    const statsConsult = consultRes.data.stats;

    // on additionne les satats de 2 sources le ?. (optionnal chaining) evite un crash su statappels est null
    const total =
      (statsAppels?.récupérés || 0) + (statsConsult?.récupérés || 0);
    const nouveaux =
      (statsAppels?.nouveaux || 0) + (statsConsult?.nouveaux || 0);

    console.log(`Extraits: ${total} | Nouveaux: ${nouveaux}`);

    return {
      total,
      nouveaux,
      appels: statsAppels?.récupérés || 0,
      consultations: statsConsult?.récupérés || 0,
    };
  } catch (error) {
    console.error("Erreur extraction:", error.message);
    throw error;
  }
}

module.exports = { extraireOffres };
