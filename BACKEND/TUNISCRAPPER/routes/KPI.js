// Modèles eli sta3malnahom mel base  : Extraction (statut,datedebut,datefin), AppelOffre (statut_validation,correction_manuelle,date_class,createdAt,updatedAt),
// Task (status:todo|done, deadline, assignee, createdAt), User (isActive, role, updatedAt)

const router = require("express").Router();
const Extraction = require("../models/ExtractionModel");
const AppelOffre = require("../models/AppelOffreModel");
const Task = require("../models/Taches");
const User = require("../models/UserModel");
const mongoose = require("mongoose");

// helpers fonctions utilitaires
//transforme date vers 2026-05
//exemple date = "2026-05-12" tostring twali 2026-05-12T10:20:00.000Z w baeed slice bsh twali 2026-05
const monthKey = (date) => new Date(date).toISOString().slice(0, 7);

//pour regrouper des valeurs par mois
//prend liste de docs regroupe par mois et retourne tableau trie (hedha produit ldonner des graphique mesnsuelles)
const groupByMonth = (docs, dateFn, valueFn) => {
  const map = {}; //objet vide
  docs.forEach((d) => {
    //parcourir chaque document
    const dt = dateFn(d); //recupére date
    if (!dt) return; //ignore kan msh date
    const m = monthKey(dt); //convertit en mois
    if (!map[m]) map[m] = []; //cree tableau si inexistant
    map[m].push(valueFn(d)); //ajout valeur (exemple nstha9oha fy duree extraction)
  });
  return Object.entries(map) //transforme objet en tableau
    .sort(([a], [b]) => a.localeCompare(b)) //trier mois
    .map(([mois, vals]) => ({ mois, vals })); //format finale
};

//calcule moyenne exemple [1.2.3] ta3ty 6 / 3 = 2
const avg = (arr) =>
  arr.length
    ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100
    : null;

//calcule pourcentage exemple 2/5 ta3ty 40% pourcentage avec decimale 2  yretourni null kn divison par 0
const pct = (num, den) => (den ? Math.round((num / den) * 10000) / 100 : null);

/**
 * 1 : Taux de disponibilité de la plateforme
 * Source : collection Extraction — statut TERMINEE = succès
 * GET /api/kpi/s1/disponibilite
 * { taux_disponibilite, mensuel:[{mois, taux}] }
 */
router.get("/s1/disponibilite", async (req, res) => {
  try {
    //lean retourne objet js simple plus rapide
    const docs = await Extraction.find({}).lean();
    //garde juste extractions terminées
    const ok = docs.filter((d) => d.statut === "TERMINEE").length;
    const taux = pct(ok, docs.length) ?? 100;

    //stcokage
    const byMonth = {};
    docs.forEach((d) => {
      if (!d.datedebut) return;
      const m = monthKey(d.datedebut);
      if (!byMonth[m]) byMonth[m] = { ok: 0, total: 0 };
      byMonth[m].total++;
      if (d.statut === "TERMINEE") byMonth[m].ok++;
    });

    //creation resultat finale (transforme objet ltableaux)
    const mensuel = Object.entries(byMonth)
      .sort()
      .map(([mois, v]) => ({ mois, taux: pct(v.ok, v.total) ?? 0 }));

    //retourne json api
    res.json({ taux_disponibilite: taux, mensuel });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 2 : Taux d'extractions réussies
 * Source : Extraction.statut === "TERMINEE"
 * GET /api/kpi/s1/extractions
 * { taux_extractions_reussies, total, reussies }
 */
router.get("/s1/extractions", async (req, res) => {
  try {
    const total = await Extraction.countDocuments();
    const reussies = await Extraction.countDocuments({ statut: "TERMINEE" });
    res.json({
      taux_extractions_reussies: pct(reussies, total),
      total,
      reussies,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 3 : Utilisateurs actifs (30 derniers jours)
 * Source : User.updatedAt >= now - 30j  (proxy de last_active)
 * GET /api/kpi/s1/utilisateurs
 *  { actifs, total }
 */
router.get("/s1/utilisateurs", async (req, res) => {
  try {
    const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const total = await User.countDocuments();
    const actifs = await User.countDocuments({ updatedAt: { $gte: cutoff } });
    res.json({ actifs, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 4 : Délai moyen d'extraction web
 * Source : Extraction.datedebut  datefin (en secondes)
 * GET /api/kpi/s1/delai-extraction
 * { delai_moyen_s, mensuel:[{mois, delai}] }
 */
router.get("/s1/delai-extraction", async (req, res) => {
  try {
    const docs = await Extraction.find({
      datedebut: { $exists: true, $ne: null },
      datefin: { $exists: true, $ne: null },
    }).lean();

    const durees = docs
      .map((d) => {
        const dur = (new Date(d.datefin) - new Date(d.datedebut)) / 1000;
        return dur > 0 ? { dur, date: d.datedebut } : null;
      })
      .filter(Boolean);

    const mensuel = groupByMonth(
      durees,
      (d) => d.date,
      (d) => d.dur,
    ).map(({ mois, vals }) => ({ mois, delai: avg(vals) }));

    res.json({ delai_moyen_s: avg(durees.map((d) => d.dur)), mensuel });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 *   Précision du modèle IA
 * Source : AppelOffre — correction_manuelle:false = correct
 * (si IA a classifié et employé n'a pas corrigé IA était juste)
 * GET /api/kpi/s2/precision-ia
 *  { precision_ia_pct, total, corrects }
 */
router.get("/s2/precision-ia", async (req, res) => {
  try {
    // On ne compte que les AO qui ont été classifiés par l'IA (date_class exists)
    const total = await AppelOffre.countDocuments({
      date_class: { $exists: true, $ne: null },
    });
    const corrects = await AppelOffre.countDocuments({
      date_class: { $exists: true, $ne: null },
      correction_manuelle: { $ne: true },
    });
    res.json({ precision_ia_pct: pct(corrects, total), total, corrects });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 2 : Taux de catégories IA couvertes
 * Source : AppelOffre — secteur présent = classifié
 * GET /api/kpi/s2/categories
 * { taux_categories_couvertes_pct, repartition:{[secteur]:count} }
 */
router.get("/s2/categories", async (req, res) => {
  try {
    const total = await AppelOffre.countDocuments();
    const classifies = await AppelOffre.countDocuments({
      secteur: { $exists: true, $ne: null, $ne: "" },
    });

    // Répartition par secteur
    const agg = await AppelOffre.aggregate([
      //match filtre documents
      { $match: { secteur: { $exists: true, $ne: null } } },
      { $group: { _id: "$secteur", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const repartition = {};
    agg.forEach((r) => {
      if (r._id) repartition[r._id] = r.count;
    });

    res.json({
      taux_categories_couvertes_pct: pct(classifies, total),
      repartition,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * S2-3 : Taux de validations sans correction
 * Source : AppelOffre — statut_validation:"validé" ET correction_manuelle:false
 * GET /api/kpi/s2/validation
 * → { taux_validation_sans_correction_pct, total_validations, sans_correction }
 */
router.get("/s2/validation", async (req, res) => {
  try {
    const total_validations = await AppelOffre.countDocuments({
      statut_validation: "validé",
    });
    const sans_correction = await AppelOffre.countDocuments({
      statut_validation: "validé",
      correction_manuelle: { $ne: true },
    });

    // Mensuel : grouper par updatedAt (date de validation)
    const docs = await AppelOffre.find({ statut_validation: "validé" })
      // recuperer seulement champ bel select
      .select("correction_manuelle updatedAt")
      .lean();

    const byMonth = {};
    docs.forEach((d) => {
      const m = monthKey(d.updatedAt);
      if (!byMonth[m]) byMonth[m] = { sansCor: 0, total: 0 };
      byMonth[m].total++;
      if (!d.correction_manuelle) byMonth[m].sansCor++;
    });

    const mensuel = Object.entries(byMonth)
      .sort()
      .map(([mois, v]) => ({ mois, taux: pct(v.sansCor, v.total) }));

    res.json({
      taux_validation_sans_correction_pct: pct(
        sans_correction,
        total_validations,
      ),
      total_validations,
      sans_correction,
      mensuel,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 4 : Délai moyen de validation par item
 * Source : AppelOffre — de date_class (quand IA a classifié) à updatedAt (quand validé)
 * GET /api/kpi/s2/delai-validation
 *  { delai_moyen_h, mensuel:[{mois, delai_moyen_h}] }
 */
router.get("/s2/delai-validation", async (req, res) => {
  try {
    const docs = await AppelOffre.find({
      statut_validation: "validé",
      date_class: { $exists: true, $ne: null },
    })
      .select("date_class updatedAt")
      .lean();

    const durees = docs
      .map((d) => {
        const dur =
          //new date converti string date mongodb lobjet date js
          (new Date(d.updatedAt) - new Date(d.date_class)) / (1000 * 3600);
        return dur > 0 ? { dur, date: d.date_class } : null;
      })
      .filter(Boolean);

    const mensuel = groupByMonth(
      durees,
      (d) => d.date,
      (d) => d.dur,
    ).map(({ mois, vals }) => ({ mois, delai_moyen_h: avg(vals) }));

    res.json({ delai_moyen_h: avg(durees.map((d) => d.dur)), mensuel });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 1 : Taux de complétion des tâches
 * Source : Task.status === "done"
 * GET /api/kpi/s3/tasks
 *  { taux_completion_pct, done, total }
 */
router.get("/s3/tasks", async (req, res) => {
  try {
    const total = await Task.countDocuments();
    const done = await Task.countDocuments({ status: "done" });
    res.json({ taux_completion_pct: pct(done, total), done, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 2 : Performance employés (taux de retard)
 * Source : Task — si updatedAt > deadline ET status="done" → retard
 * GET /api/kpi/s3/performance
 *  { performance:[{ user, taux_retard, total, retards }] }
 */
router.get("/s3/performance", async (req, res) => {
  try {
    const now = new Date();
    const docs = await Task.find({
      deadline: { $exists: true },
    })
      //cela remplace id user par vrai object
      .populate("assignee", "name email")
      .lean();

    const byUser = {};
    docs.forEach((d) => {
      if (!d.assignee) return;

      const uid = d.assignee._id.toString();
      const name = d.assignee.name || d.assignee.email || uid;

      if (!byUser[uid]) {
        byUser[uid] = {
          name,
          total: 0,
          done: 0,
          retards: 0,
        };
      }

      byUser[uid].total++;

      // tâche terminée
      if (d.status === "done") {
        byUser[uid].done++;

        // terminée en retard
        if (new Date(d.updatedAt) > new Date(d.deadline)) {
          byUser[uid].retards++;
        }
      }

      // tâche non terminée mais deadline dépassée
      else {
        if (new Date(d.deadline) < now) {
          byUser[uid].retards++;
        }
      }
    });

    const performance = Object.values(byUser).map((v) => ({
      user: v.name,
      taux_retard: pct(v.retards, v.total),
      total: v.total,
      retards: v.retards,
      done: v.done,
    }));

    res.json({ performance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 3 : Progression tâches vs temps estimé par projet
 * Source : Task — groupé par appelOffre (projet)
 *   - duree_estimee  = nb jours entre createdAt et deadline
 *   - duree_actuelle = nb jours entre createdAt et updatedAt (ou now si todo)
 * GET /api/kpi/s3/progression
 * { par_projet:[{ projet, duree_estimee, duree_actuelle }] }
 */
router.get("/s3/progression", async (req, res) => {
  try {
    const docs = await Task.find({
      deadline: { $exists: true },
      createdAt: { $exists: true },
    })
      .populate("appelOffre", "titre référence")
      .lean();

    const byProjet = {};
    const now = Date.now();

    docs.forEach((d) => {
      const proj =
        d.appelOffre?.titre ||
        d.appelOffre?.référence ||
        d.appelOffre?._id?.toString() ||
        "Sans projet";
      if (!byProjet[proj]) byProjet[proj] = { estimee: [], actuelle: [] };

      const created = new Date(d.createdAt).getTime();
      const est =
        (new Date(d.deadline).getTime() - created) / (1000 * 3600 * 24);
      const act =
        d.status === "done"
          ? (new Date(d.updatedAt).getTime() - created) / (1000 * 3600 * 24)
          : (now - created) / (1000 * 3600 * 24);

      if (est > 0) byProjet[proj].estimee.push(est);
      if (act > 0) byProjet[proj].actuelle.push(act);
    });

    const par_projet = Object.entries(byProjet).map(([projet, v]) => ({
      projet,
      duree_estimee: Math.round(avg(v.estimee) * 100) / 100 || 0,
      duree_actuelle: Math.round(avg(v.actuelle) * 100) / 100 || 0,
    }));

    res.json({ par_projet });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 4 : Délai moyen de traitement d'un appel d'offre
 * Source : AppelOffre — de createdAt (extraction) à updatedAt (validation)
 *          uniquement statut_validation:"validé"
 * GET /api/kpi/s3/delai-ao
 *  { delai_moyen_j, mensuel:[{mois, delai_moyen_j}] }
 */
router.get("/s3/delai-ao", async (req, res) => {
  try {
    const docs = await AppelOffre.find({ statut_validation: "validé" })
      .select("createdAt updatedAt")
      .lean();

    const durees = docs
      .map((d) => {
        const dur =
          (new Date(d.updatedAt) - new Date(d.createdAt)) / (1000 * 3600 * 24);
        return dur > 0 ? { dur, date: d.createdAt } : null;
      })
      .filter(Boolean);

    const mensuel = groupByMonth(
      durees,
      (d) => d.date,
      (d) => d.dur,
    ).map(({ mois, vals }) => ({ mois, delai_moyen_j: avg(vals) }));

    res.json({ delai_moyen_j: avg(durees.map((d) => d.dur)), mensuel });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 1 : Temps le plus élevé par tâche par projet (7 derniers mois)
 * VERSION EMPLOYÉ : filtré par l'employé connecté
 * GET /api/kpi/s3/temps-eleve?userId=...
 */
router.get("/s3/temps-eleve", async (req, res) => {
  try {
    const userId = req.query.userId;
    if (!userId) return res.status(400).json({ error: "userId est requis" });

    const now = new Date();
    const debut = new Date(now.getFullYear(), now.getMonth(), 1);
    const fin = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const docs = await Task.find({
      assignee: new mongoose.Types.ObjectId(userId),
      createdAt: { $gte: debut, $lte: fin },
    })
      .populate("appelOffre", "titre référence")
      .lean();

    const myTodo = docs.filter((d) => d.status !== "done").length;
    const myDone = docs.filter((d) => d.status === "done").length;
    const myTotal = docs.length;

    const taches = docs
      .map((d) => {
        const projet =
          d.appelOffre?.titre || d.appelOffre?.référence || "Sans projet";
        const estime = d.deadline
          ? Math.round(
              ((new Date(d.deadline) - new Date(d.createdAt)) / (1000 * 3600)) *
                100,
            ) / 100
          : 0;
        const actuel =
          d.status === "done"
            ? Math.round(
                ((new Date(d.updatedAt) - new Date(d.createdAt)) /
                  (1000 * 3600)) *
                  100,
              ) / 100
            : Math.round(
                ((now - new Date(d.createdAt)) / (1000 * 3600)) * 100,
              ) / 100;
        return {
          titre: d.titre || d.title || projet,
          projet,
          status: d.status,
          estime: Math.max(estime, 0),
          actuel: Math.max(actuel, 0),
        };
      })
      .sort((a, b) => b.actuel - a.actuel);

    res.json({ todo: myTodo, done: myDone, total: myTotal, taches });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Répartition des appels d'offres par statut
 * GET /api/kpi/s2/statuts-ao
 */
router.get("/s2/statuts-ao", async (req, res) => {
  try {
    const now = new Date();
    //compter docuenet mongodb
    const valide = await AppelOffre.countDocuments({
      statut_validation: "validé",
    });

    const rejete = await AppelOffre.countDocuments({
      statut_validation: "rejeté",
    });

    // en_attente + non expiré = actif
    const actif = await AppelOffre.countDocuments({
      statut_validation: "en_attente",
      $or: [
        { dateExpération: { $gte: now } },
        { dateExpération: null },
        { dateExpération: { $exists: false } },
      ],
    });

    // en_attente + expiré
    const expire = await AppelOffre.countDocuments({
      statut_validation: "en_attente",
      dateExpération: { $lt: now, $exists: true, $ne: null },
    });

    const total = valide + rejete + actif + expire;
    res.json({ valide, rejete, actif, expire, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;
