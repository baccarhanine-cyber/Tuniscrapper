const cron = require("node-cron");
const AppelOffre = require("../models/AppelOffreModel");

// fonction principale avec async
const cleanupAppelsOffre = async () => {
  const now = new Date();
  console.log(`[CRON] Démarrage du cleanup à ${now.toISOString()}`);

  try {
    // 1. Supprimer les appels d'offre expirés (dateExpération dépassée)
    const expiredResult = await AppelOffre.deleteMany({
      dateExpération: { $lt: now }, //
    });

    // 2. Supprimer les appels d'offre validés depuis +30 jours
    //30 j 24heure 60minure 60secondes 1000millisecondes
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const validatedResult = await AppelOffre.deleteMany({
      statut_validation: "validé", //  ye tkoun statut validé
      updatedAt: { $lt: thirtyDaysAgo }, // dernier modification ilya de 30jours
    });

    console.log(`[CRON]  Expirés supprimés : ${expiredResult.deletedCount}`);
    console.log(`[CRON]  Validés supprimés : ${validatedResult.deletedCount}`);

    //retourn objettttt avec stats de nettoyage
    return {
      expiresSupprimés: expiredResult.deletedCount,
      validesSupprimés: validatedResult.deletedCount,
      executéLe: now.toISOString(),
    };
  } catch (error) {
    console.error("[CRON]  Erreur :", error.message);
    throw error;
  }
};

// fonction pour planifier le cron chaque nuit à 2h00
//0 minite heure=2 mois jour semaine
const startCleanupCron = () => {
  cron.schedule("0 2 * * *", cleanupAppelsOffre, {
    timezone: "Africa/Tunis",
  });
  console.log("[CRON]  Cleanup planifié chaque nuit à 2h00");
};

module.exports = { startCleanupCron, cleanupAppelsOffre };
