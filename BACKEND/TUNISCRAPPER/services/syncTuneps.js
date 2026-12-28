const AppelOffre = require("../models/AppelOffreModel");
const {
  fetchAppelsOffres,
  fetchConsultations,
} = require("../services/tunepsFetcher");
const { mapAppelOffre, mapConsultation } = require("../services/tunepsMapper");

async function syncTuneps() {
  try {
    const appels = await fetchAppelsOffres();
    const consultations = await fetchConsultations();

    //recupere toutes les AO depuis l'api
    for (let item of appels) {
      const data = mapAppelOffre(item);

      await AppelOffre.updateOne(
        { réference: data.réference },
        { $set: data },
        { upsert: true }, //baeed mapp donne namlou uosert lel mongodb (yanu kan existe deja namlou mise a jour kn lee namlou creation et evitent doublons)
      );
    }

    for (let item of consultations) {
      const data = mapConsultation(item);

      await AppelOffre.updateOne(
        { réference: data.réference },
        { $set: data },
        { upsert: true },
      );
    }

    console.log("Synchronisation terminée");
  } catch (err) {
    console.error(err);
  }
}

module.exports = syncTuneps;
