const Task = require("../models/Taches");
const AppelOffre = require("../models/AppelOffreModel");
const NotificationService = require("../services/NotificationService");

// GET /tasks
exports.getAllTasks = async (req, res) => {
  try {
    const filter = req.user.role === "employé" ? { assignee: req.user.id } : {};

    const tasks = await Task.find(filter)
      .populate("assignee", "name email role")
      .populate(
        "appelOffre",
        "référence titre Avis promoteur dateExpération nature type pays",
      )
      .populate("createdBy", "name email")
      //trie par deadline croissant
      .sort({ deadline: 1 });

    res.status(200).json({ success: true, count: tasks.length, tasks });
  } catch (error) {
    console.error("Erreur getAllTasks :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//GET /tasks/:id
exports.getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate("assignee", "name email role")
      .populate(
        "appelOffre",
        "référence titre Avis promoteur dateExpération nature type pays",
      )
      .populate("createdBy", "name email");

    if (!task)
      return res
        .status(404)
        .json({ success: false, message: "Tâche introuvable." });

    if (
      req.user.role === "employé" &&
      task.assignee._id.toString() !== req.user.id
    )
      return res.status(403).json({ success: false, message: "Accès refusé." });

    res.status(200).json({ success: true, task });
  } catch (error) {
    console.error("Erreur getTaskById :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//  POST /tasks
exports.createTask = async (req, res) => {
  try {
    if (req.user.role === "employé")
      return res.status(403).json({ success: false, message: "Accès refusé." });

    const { title, assignee, appelOffre, priority, deadline } = req.body;
    const existingTask = await Task.findOne({ appelOffre });
    if (existingTask) {
      return res.status(409).json({
        success: false,
        message: "Cet appel d'offre est déjà assigné à cet employé.",
      });
    }
    const task = await Task.create({
      title,
      assignee,
      appelOffre,
      priority,
      deadline,
      createdBy: req.user.id,
    });

    const populated = await Task.findById(task._id)
      .populate("assignee", "name email role")
      .populate(
        "appelOffre",
        "référence titre Avis promoteur dateExpération nature type pays",
      )
      .populate("createdBy", "name email");

    //  Notification : tâche assignée à l'employé
    await NotificationService.createNotification(
      assignee, // employeId
      "tache", // type
      `Nouvelle tâche assignée : ${title}`, // message
    );

    res.status(201).json({
      success: true,
      message: "Tâche créée avec succès.",
      task: populated,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res
        .status(400)
        .json({ success: false, message: messages.join(". ") });
    }
    console.error("Erreur createTask :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

// POST /tasks/bulk (barshaaaa lot ta3 tasks )
exports.createBulkTasks = async (req, res) => {
  try {
    if (req.user.role === "employé")
      return res.status(403).json({ success: false, message: "Accès refusé." });

    const {
      assignee,
      avis,
      quantite,
      priority = "medium",
      deadline,
      titlePrefix = "Traiter",
    } = req.body;

    if (!assignee || !avis || !quantite || !deadline) {
      return res.status(400).json({
        success: false,
        message: "assignee, avis, quantite et deadline sont requis.",
      });
    }
    //1.recupere ao deja utilis

    const alreadyAssigned = await Task.distinct("appelOffre");

    //filtre ao disponible
    const appels = await AppelOffre.find({
      Avis: avis,
      _id: { $nin: alreadyAssigned },
      dateExpération: { $gte: new Date() },
    })
      //les plus recent tout d'aboard
      .sort({ dateDePublication: -1 })
      .limit(Number(quantite));

    if (appels.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Aucun appel de type "${avis}" disponible à assigner.`,
      });
    }

    const tasksToCreate = appels.map((appel) => ({
      title: `${titlePrefix} — ${appel.référence}`,
      assignee,
      appelOffre: appel._id,
      priority,
      deadline,
      createdBy: req.user.id,
      status: "todo",
    }));

    const created = await Task.insertMany(tasksToCreate);

    const populated = await Task.find({
      _id: { $in: created.map((t) => t._id) },
    })
      .populate("assignee", "name email role")
      .populate(
        "appelOffre",
        "référence titre Avis promoteur dateExpération nature type pays",
      )
      .populate("createdBy", "name email");

    //  Notification : lot de tâches assignées
    await NotificationService.createNotification(
      assignee, // employeId
      "tache", // type
      `${populated.length} nouvelles tâches vous ont été assignées (${avis})`, // message
    );

    res.status(201).json({
      success: true,
      message: `${populated.length} tâche(s) créée(s) avec succès.`,
      count: populated.length,
      tasks: populated,
    });
  } catch (error) {
    console.error("Erreur createBulkTasks :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//  PUT /tasks/:id
exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task)
      return res
        .status(404)
        .json({ success: false, message: "Tâche introuvable." });

    if (req.user.role === "employé") {
      if (task.assignee.toString() !== req.user.id)
        return res
          .status(403)
          .json({ success: false, message: "Accès refusé." });
      if (req.body.status === undefined)
        return res.status(400).json({
          success: false,
          message: "Vous pouvez uniquement modifier le statut.",
        });

      const ancienStatut = task.status;
      task.status = req.body.status;
      await task.save();
    } else {
      const { title, assignee, appelOffre, priority, deadline, status } =
        req.body;
      if (title !== undefined) task.title = title;
      if (assignee !== undefined) task.assignee = assignee;
      if (appelOffre !== undefined) task.appelOffre = appelOffre;
      if (priority !== undefined) task.priority = priority;
      if (deadline !== undefined) task.deadline = deadline;
      if (status !== undefined) task.status = status;
      await task.save();
    }

    const populated = await Task.findById(task._id)
      .populate("assignee", "name email role")
      .populate(
        "appelOffre",
        "référence titre Avis promoteur dateExpération nature type pays",
      )
      .populate("createdBy", "name email");

    res
      .status(200)
      .json({ success: true, message: "Tâche mise à jour.", task: populated });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res
        .status(400)
        .json({ success: false, message: messages.join(". ") });
    }
    console.error("Erreur updateTask :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//  DELETE /tasks/:id
exports.deleteTask = async (req, res) => {
  try {
    if (req.user.role === "employé")
      return res.status(403).json({ success: false, message: "Accès refusé." });

    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task)
      return res
        .status(404)
        .json({ success: false, message: "Tâche introuvable." });

    res.status(200).json({ success: true, message: "Tâche supprimée." });
  } catch (error) {
    console.error("Erreur deleteTask :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

// GET /tasks/available-appels?assignee=<id>
exports.getAvailableAppels = async (req, res) => {
  try {
    const { assignee } = req.query;

    // Les appelOffres déjà assignés à cet employé
    const alreadyAssigned = assignee ? await Task.distinct("appelOffre") : [];

    const appels = await AppelOffre.find({
      _id: { $nin: alreadyAssigned },
      dateExpération: { $gte: new Date() },
    }).sort({ dateDePublication: -1 });

    res.status(200).json({ success: true, appels });
  } catch (error) {
    console.error("Erreur getAvailableAppels :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};
