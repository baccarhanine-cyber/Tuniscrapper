import { useState, useMemo, useEffect } from "react";
import DashboardLayout from "./ui/DashboardLayout";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { notify } from "../utils/notify";

import {
  Plus,
  Search,
  ClipboardList,
  User,
  Calendar,
  Flag,
  CheckCircle2,
  Clock,
  Edit,
  Trash2,
  Save,
  AlertTriangle,
  Zap,
  Loader2,
  Layers,
  ChevronDown,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "./ui/dialog";
import { Label } from "./ui/label";
import { Badge } from "./ui/Badge";
import { cn } from "./ui/utils";
import { triggerKpiRefresh } from "../Services/UserKpi";
import {
  getAllAppels,
  getAllEmployes,
  getAllTasks,
  createTask,
  createBulkTasks,
  updateTask,
  deleteTask,
  getAvailableAppels,
} from "../Services/ApiTaches";

// Configs

const priorityConfig = {
  high: {
    label: "Haute",
    class: "bg-destructive/10 text-destructive border-destructive/20",
  },
  medium: {
    label: "Moyenne",
    class: "bg-warning/10 text-warning border-warning/20",
  },
  low: {
    label: "Basse",
    class: "bg-primary/10 text-primary border-primary/20",
  },
};

const avisConfig = {
  "Appel d'offre": {
    label: "Appel d'offre",
    class: "bg-blue-50 text-blue-700 border-blue-200",
  },
  "avis consultation": {
    label: "Avis consultation",
    class: "bg-teal-50 text-teal-700 border-teal-200",
  },
};

//determine niveau d'urgence selon la date d'expiration
const getUrgency = (dateExpiration) => {
  if (!dateExpiration) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.ceil((new Date(dateExpiration) - today) / 86400000); //millesecondes dans 1 jour
  if (days < 0)
    return {
      label: "Expiré",
      class: "bg-gray-100 text-gray-500 border-gray-200",
      icon: null,
    };
  if (days <= 3)
    return {
      label: "Urgent",
      class: "bg-red-100 text-red-600 border-red-200",
      icon: "alert",
    };
  if (days <= 7)
    return {
      label: "Proche",
      class: "bg-orange-100 text-orange-600 border-orange-200",
      icon: "zap",
    };
  return {
    label: "Actif",
    class: "bg-green-100 text-green-700 border-green-200",
    icon: null,
  };
};

//formate les dates francais
const fmt = (d) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");

//  SimpleSelect
const SimpleSelect = ({
  value,
  onChange,
  placeholder,
  children,
  className,
}) => (
  <div className="relative">
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "w-full h-10 px-3 pr-8 rounded-md border border-input bg-white text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer",
        !value && "text-gray-400",
        className,
      )}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {children}
    </select>
    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50 pointer-events-none" />
  </div>
);

//  Forms

const emptyFormSingle = {
  title: "",
  assignee: "",
  appelOffre: "",
  priority: "medium",
  deadline: "",
};
const emptyFormBulk = {
  assignee: "",
  avis: "",
  quantite: 10,
  priority: "medium",
  deadline: "",
  titlePrefix: "Traiter",
};

// Composant

const Taches = () => {
  const [tasks, setTasks] = useState([]);
  const [appels, setAppels] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  // ── Filtres ──
  const [search, setSearch] = useState("");
  const [filterEmploye, setFilterEmploye] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [mode, setMode] = useState("single");
  const [formSingle, setFormSingle] = useState(emptyFormSingle);
  const [formBulk, setFormBulk] = useState(emptyFormBulk);

  const [filteredAppels, setFilteredAppels] = useState([]);
  const [loadingAppels, setLoadingAppels] = useState(false);

  //charger seuelement les appels disponibles pour un employé
  const loadAvailableAppels = async (assigneeId) => {
    if (!assigneeId) {
      setFilteredAppels(appels);
      return;
    }

    try {
      setLoadingAppels(true);

      const res = await getAvailableAppels(assigneeId);

      setFilteredAppels(res.data?.appels ?? []);
    } catch {
      setFilteredAppels(appels);
    } finally {
      setLoadingAppels(false);
    }
  };

  //  Validation Single
  const validateSingleForm = () => {
    const newErrors = {};

    if (!formSingle.appelOffre)
      newErrors.appelOffre = "Veuillez sélectionner un appel d'offre";

    if (!formSingle.title.trim()) newErrors.title = "Le titre est obligatoire";

    if (!formSingle.assignee)
      newErrors.assignee = "Veuillez assigner un employé";

    if (!formSingle.deadline)
      newErrors.deadline = "La date limite est obligatoire";
    else if (new Date(formSingle.deadline) < new Date())
      newErrors.deadline = "La date ne peut pas être dans le passé";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Validation Bulk
  const validateBulkForm = () => {
    const newErrors = {};

    if (!formBulk.avis) newErrors.avis = "Veuillez choisir un type d'appel";

    if (!formBulk.quantite || formBulk.quantite < 1)
      newErrors.quantite = "La quantité doit être supérieure à 0";

    if (!formBulk.assignee) newErrors.assignee = "Veuillez assigner un employé";

    if (!formBulk.deadline)
      newErrors.deadline = "La date limite est obligatoire";
    else if (new Date(formBulk.deadline) < new Date())
      newErrors.deadline = "La date ne peut pas être dans le passé";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  //chargement initiale
  useEffect(() => {
    const load = async () => {
      try {
        const [tRes, aRes, uRes] = await Promise.all([
          getAllTasks(),
          getAllAppels(),
          getAllEmployes(),
        ]);
        setTasks(tRes.data?.tasks ?? []);
        setAppels(
          //normalisation appel gere 2 cas kn fama probleme backedn
          Array.isArray(aRes.data) ? aRes.data : (aRes.data?.data ?? []),
        );
        setUsers(uRes.data?.users ?? []);
      } catch (err) {
        notify.error("Erreur chargement", "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  useEffect(() => {
    setFilteredAppels(appels);
  }, [appels]);

  //  Filtrer uniquement les employés actifs
  const activeEmployees = useMemo(() => {
    return users.filter(
      (u) =>
        u.isActive &&
        !u.isBanned &&
        (u.role === "employé" || u.role === "employe"), // accepte les deux orthographes
    );
  }, [users]);

  //calcule nombre de taches par employé
  const workloadMap = useMemo(() => {
    const map = {};
    activeEmployees.forEach((u) => {
      map[u._id] = tasks.filter(
        (t) => t.assignee?._id === u._id && t.status === "todo",
      ).length;
    });
    return map;
  }, [tasks, activeEmployees]);

  //compte combien ao disponibles pour un type
  const availableCount = useMemo(() => {
    if (!formBulk.avis) return 0;
    return appels.filter((a) => a.Avis === formBulk.avis).length;
  }, [appels, formBulk.avis]);

  //  Filtrage
  const filtered = tasks.filter((t) => {
    const matchSearch =
      //igne minsicule et majusicule
      t.title?.toLowerCase().includes(search.toLowerCase()) ||
      t.assignee?.name?.toLowerCase().includes(search.toLowerCase());
    const matchEmploye = !filterEmploye || t.assignee?._id === filterEmploye;
    const matchPriority = !filterPriority || t.priority === filterPriority;
    const matchStatus = !filterStatus || t.status === filterStatus;
    return matchSearch && matchEmploye && matchPriority && matchStatus;
  });

  const hasActiveFilters =
    filterEmploye || filterPriority || filterStatus || search;

  const resetFilters = () => {
    setSearch("");
    setFilterEmploye("");
    setFilterPriority("");
    setFilterStatus("");
  };

  //  Dialog
  const openCreate = () => {
    setEditingTask(null);
    setMode("single");
    setErrors({});
    setFormSingle(emptyFormSingle);
    setFormBulk(emptyFormBulk);
    setDialogOpen(true);
  };

  //charge donnes existanes
  const openEdit = (task) => {
    setEditingTask(task);
    setMode("single");
    setErrors({});
    setFormSingle({
      title: task.title,
      assignee: task.assignee?._id || task.assignee || "",
      appelOffre: task.appelOffre?._id || task.appelOffre || "",
      priority: task.priority,
      deadline: task.deadline ? task.deadline.slice(0, 10) : "",
    });
    setDialogOpen(true);
  };

  //creation ou modification
  const handleSaveSingle = async () => {
    const isValid = validateSingleForm();
    if (!isValid) return;

    try {
      setSaving(true);
      if (editingTask) {
        const res = await updateTask(editingTask._id, formSingle);
        setTasks((prev) =>
          prev.map((t) =>
            t._id === editingTask._id ? (res.data?.task ?? res.data) : t,
          ),
        );
        notify.success("Tâche modifiée avec succès");
      } else {
        const res = await createTask(formSingle);
        setTasks((prev) => [...prev, res.data?.task ?? res.data]);
        notify.success("Tâche attribuée avec succès");
      }
      triggerKpiRefresh();
      setDialogOpen(false);
    } catch (err) {
      notify.error("Erreur lors de l'opération", "error");
    } finally {
      setSaving(false);
    }
  };
  //creation mutiple tasks
  const handleSaveBulk = async () => {
    const isValid = validateBulkForm();
    if (!isValid) return;

    try {
      setSaving(true);
      const res = await createBulkTasks({
        ...formBulk,
        quantite: Number(formBulk.quantite),
      });
      const newTasks = res.data?.tasks ?? [];
      //ajout nouvelle taches
      setTasks((prev) => [...prev, ...newTasks]);
      triggerKpiRefresh();
      notify.success(`${newTasks.length} tâche(s) créée(s) avec succès`);
      setDialogOpen(false);
    } catch (err) {
      notify.error({
        title: "Erreur",
        description: err.response?.data?.message || err.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  //supprimer tachebackedn et retire tache localement
  const handleDelete = async (id) => {
    try {
      await deleteTask(id);
      setTasks((prev) => prev.filter((t) => t._id !== id));
      triggerKpiRefresh();
      notify.success("Tâche supprimée");
    } catch (err) {
      notify.error({
        title: "Erreur",
        description: err.response?.data?.message || err.message,
        variant: "destructive",
      });
    }
  };

  const selectedAppelInForm = appels.find(
    (a) => a._id === formSingle.appelOffre,
  );
  // APRÈS
  const activeUsers = users.filter(
    (u) => u.isActive && !u.isBanned && u.role === "employé",
  );
  if (loading)
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64 gap-3 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin" /> Chargement...
        </div>
      </DashboardLayout>
    );

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Gestion des Tâches
          </h1>
          <p className="text-muted-foreground mt-1">
            Attribution et suivi des tâches par appel d'offre
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Attribuer une tâche
        </Button>
      </div>

      {/* ── Filtres ── */}
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-white"
          />
        </div>

        <SimpleSelect
          value={filterEmploye}
          onChange={setFilterEmploye}
          placeholder=""
          className="w-[180px]"
        >
          <option value="">Tous les employés</option>
          {activeEmployees.map((u) => (
            <option key={u._id} value={u._id}>
              {u.name}
            </option>
          ))}
        </SimpleSelect>

        <SimpleSelect
          value={filterPriority}
          onChange={setFilterPriority}
          placeholder="Toutes priorités"
          className="w-[160px]"
        >
          <option value="high">Haute</option>
          <option value="medium">Moyenne</option>
          <option value="low">Basse</option>
        </SimpleSelect>

        <SimpleSelect
          value={filterStatus}
          onChange={setFilterStatus}
          placeholder="Tous statuts"
          className="w-[150px]"
        >
          <option value="">Tous statuts</option>
          <option value="todo">À faire</option>
          <option value="done">Terminé</option>
        </SimpleSelect>

        {hasActiveFilters && (
          <button
            onClick={resetFilters}
            className="flex items-center gap-1.5 px-3 h-10 rounded-md border border-red-200 bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 transition-colors"
          >
            <X className="w-4 h-4" />
            Réinitialiser
          </button>
        )}

        <span className="text-xs text-muted-foreground ml-auto">
          {filtered.length} résultat{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Tableau */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                {[
                  "Tâche",
                  "Appel d'offre",
                  "Avis",
                  "Assigné à",
                  "Priorité",
                  "Deadline",
                  "Urgence",
                  "Statut",
                  "Actions",
                ].map((h, i) => (
                  <th
                    key={i}
                    className={`p-3 font-semibold text-foreground ${i === 8 ? "text-right" : "text-left"}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="text-center py-12 text-muted-foreground"
                  >
                    Aucune tâche trouvée
                  </td>
                </tr>
              ) : (
                filtered.map((task) => {
                  const urgency = getUrgency(task.appelOffre?.dateExpération);
                  const avisCfg = avisConfig[task.appelOffre?.Avis] || null;
                  return (
                    <tr
                      key={task._id}
                      className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors"
                    >
                      <td className="p-3">
                        <span className="font-medium text-foreground">
                          {task.title}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="text-primary font-medium text-xs">
                          {task.appelOffre?.référence ?? "—"}
                        </span>
                        <p className="text-xs text-muted-foreground truncate max-w-[160px]">
                          {task.appelOffre?.titre}
                        </p>
                      </td>
                      <td className="p-3">
                        {avisCfg && (
                          <Badge
                            variant="outline"
                            className={`text-xs ${avisCfg.class}`}
                          >
                            {avisCfg.label}
                          </Badge>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="w-3 h-3 text-primary" />
                          </div>
                          <span className="text-foreground">
                            {task.assignee?.name ?? "—"}
                          </span>
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge
                          variant="outline"
                          className={`text-xs ${priorityConfig[task.priority]?.class ?? ""}`}
                        >
                          <Flag className="w-3 h-3 mr-1" />
                          {priorityConfig[task.priority]?.label ??
                            task.priority}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <span className="text-muted-foreground text-xs flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {fmt(task.deadline)}
                        </span>
                      </td>
                      <td className="p-3">
                        {urgency && (
                          <Badge
                            variant="outline"
                            className={`text-xs gap-1 ${urgency.class}`}
                          >
                            {urgency.icon === "alert" && (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            {urgency.icon === "zap" && (
                              <Zap className="w-3 h-3" />
                            )}
                            {urgency.label}
                          </Badge>
                        )}
                      </td>
                      <td className="p-3">
                        {task.status === "done" ? (
                          <Badge className="bg-green-100 text-green-700 border-green-200 text-xs gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Terminé
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-xs gap-1 bg-muted text-muted-foreground"
                          >
                            <Clock className="w-3 h-3" /> À faire
                          </Badge>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(task)}
                            className="p-1.5 rounded-lg hover:bg-primary/10 text-primary transition-colors"
                            title="Modifier"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(task._id)}
                            className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-primary" />
              {editingTask ? "Modifier la tâche" : "Attribuer une tâche"}
            </DialogTitle>
          </DialogHeader>

          {!editingTask && (
            <div className="flex gap-2 p-1 bg-muted rounded-lg">
              <button
                onClick={() => {
                  setMode("single");
                  setErrors({});
                }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all",
                  mode === "single"
                    ? "bg-background shadow text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <ClipboardList className="w-4 h-4" /> Appel individuel
              </button>
              <button
                onClick={() => {
                  setMode("bulk");
                  setErrors({});
                }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all",
                  mode === "bulk"
                    ? "bg-background shadow text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Layers className="w-4 h-4" /> Lot d'appels
              </button>
            </div>
          )}

          {/* ══ MODE SINGLE ══ */}
          {(mode === "single" || editingTask) && (
            <div className="space-y-4 py-2">
              {/* Appel d'offre */}
              <div className="space-y-2">
                <Label>Appel d'offre</Label>
                <SimpleSelect
                  value={formSingle.appelOffre}
                  onChange={(v) => {
                    setFormSingle({ ...formSingle, appelOffre: v }); // juste ça
                    if (errors.appelOffre)
                      setErrors((e) => ({ ...e, appelOffre: "" }));
                  }}
                  placeholder="Sélectionner un appel"
                  className={errors.appelOffre && "border-red-500"}
                >
                  {loadingAppels ? (
                    <option disabled>Chargement...</option>
                  ) : filteredAppels.length === 0 && formSingle.assignee ? (
                    <option disabled>
                      Aucun appel disponible pour cet employé
                    </option>
                  ) : (
                    filteredAppels.map((a) => {
                      const urg = getUrgency(a.dateExpération);
                      return (
                        <option key={a._id} value={a._id}>
                          {a.référence} — {a.titre?.slice(0, 40)}{" "}
                          {urg ? `[${urg.label}]` : ""}
                        </option>
                      );
                    })
                  )}
                </SimpleSelect>
                {/* ← MESSAGE ERREUR */}
                {errors.appelOffre && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {errors.appelOffre}
                  </p>
                )}
                {selectedAppelInForm && (
                  <div className="flex flex-wrap items-center gap-2 p-2 bg-muted/40 rounded-lg">
                    {avisConfig[selectedAppelInForm.Avis] && (
                      <Badge
                        variant="outline"
                        className={`text-xs ${avisConfig[selectedAppelInForm.Avis].class}`}
                      >
                        {avisConfig[selectedAppelInForm.Avis].label}
                      </Badge>
                    )}
                    {getUrgency(selectedAppelInForm.dateExpération) && (
                      <Badge
                        variant="outline"
                        className={`text-xs ${getUrgency(selectedAppelInForm.dateExpération).class}`}
                      >
                        Expire le {fmt(selectedAppelInForm.dateExpération)}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {selectedAppelInForm.promoteur}
                    </span>
                  </div>
                )}
              </div>

              {/* Titre */}
              <div className="space-y-2">
                <Label>Titre de la tâche</Label>
                <Input
                  value={formSingle.title}
                  onChange={(e) => {
                    setFormSingle({ ...formSingle, title: e.target.value });
                    if (errors.title) setErrors((e) => ({ ...e, title: "" }));
                  }}
                  className={cn(
                    "bg-white",
                    errors.title && "border-red-500 focus:ring-red-500",
                  )}
                  placeholder="Ex: Préparer le dossier technique"
                />
                {/* ← MESSAGE ERREUR */}
                {errors.title && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {errors.title}
                  </p>
                )}
              </div>

              {/* Assigné à */}
              <div className="space-y-2">
                <Label>Assigner à</Label>
                <SimpleSelect
                  value={formSingle.assignee}
                  onChange={(v) => {
                    setFormSingle({
                      ...formSingle,
                      assignee: v,
                      appelOffre: "",
                    }); // reset appelOffre
                    if (errors.assignee)
                      setErrors((e) => ({ ...e, assignee: "" }));
                    loadAvailableAppels(v); //recharge ao dispo
                  }}
                  placeholder="Sélectionner un employé"
                  className={errors.assignee && "border-red-500"}
                >
                  {activeUsers.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({workloadMap[u._id] || 0} tâche
                      {workloadMap[u._id] !== 1 ? "s" : ""})
                    </option>
                  ))}
                </SimpleSelect>
                {/* ← MESSAGE ERREUR */}
                {errors.assignee && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {errors.assignee}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Priorité</Label>
                  <SimpleSelect
                    value={formSingle.priority}
                    onChange={(v) =>
                      setFormSingle({ ...formSingle, priority: v })
                    }
                  >
                    <option value="high">Haute</option>
                    <option value="medium">Moyenne</option>
                    <option value="low">Basse</option>
                  </SimpleSelect>
                </div>

                {/* Date limite */}
                <div className="space-y-2">
                  <Label>Date limite</Label>
                  <Input
                    type="date"
                    value={formSingle.deadline}
                    onChange={(e) => {
                      setFormSingle({
                        ...formSingle,
                        deadline: e.target.value,
                      });
                      if (errors.deadline)
                        setErrors((e) => ({ ...e, deadline: "" }));
                    }}
                    className={cn(
                      "bg-white",
                      errors.deadline && "border-red-500 focus:ring-red-500",
                    )}
                  />
                  {/* ← MESSAGE ERREUR */}
                  {errors.deadline && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> {errors.deadline}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══ MODE BULK ══ */}
          {mode === "bulk" && !editingTask && (
            <div className="space-y-4 py-2">
              {/* Type d'appel */}
              <div className="space-y-2">
                <Label>Type d'appel</Label>
                <SimpleSelect
                  value={formBulk.avis}
                  onChange={(v) => {
                    setFormBulk({ ...formBulk, avis: v });
                    if (errors.avis) setErrors((e) => ({ ...e, avis: "" }));
                  }}
                  placeholder="Choisir le type"
                  className={errors.avis && "border-red-500"}
                >
                  <option value="Appel d'offre">Appel d'offre</option>
                  <option value="avis consultation">Avis consultation</option>
                </SimpleSelect>
                {/* ← MESSAGE ERREUR */}
                {errors.avis && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {errors.avis}
                  </p>
                )}
                {formBulk.avis && (
                  <p className="text-xs text-muted-foreground">
                    {availableCount} appel(s) de ce type disponible(s)
                  </p>
                )}
              </div>

              {/* Quantité */}
              <div className="space-y-2">
                <Label>Quantité à assigner</Label>
                <Input
                  type="number"
                  min={1}
                  max={availableCount || 100}
                  value={formBulk.quantite}
                  onChange={(e) => {
                    setFormBulk({ ...formBulk, quantite: e.target.value });
                    if (errors.quantite)
                      setErrors((e) => ({ ...e, quantite: "" }));
                  }}
                  placeholder="Ex: 10"
                  className={cn(
                    "bg-white",
                    errors.quantite && "border-red-500 focus:ring-red-500",
                  )}
                />
                {/* ← MESSAGE ERREUR */}
                {errors.quantite && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {errors.quantite}
                  </p>
                )}
                {formBulk.avis && formBulk.quantite > availableCount && (
                  <p className="text-xs text-orange-500">
                    Seulement {availableCount} disponible(s)
                  </p>
                )}
              </div>

              {/* Assigné à */}
              <div className="space-y-2">
                <Label>Assigner à</Label>
                <SimpleSelect
                  value={formBulk.assignee}
                  onChange={(v) => {
                    setFormBulk({ ...formBulk, assignee: v });
                    if (errors.assignee)
                      setErrors((e) => ({ ...e, assignee: "" }));
                  }}
                  placeholder="Sélectionner un employé"
                  className={errors.assignee && "border-red-500"}
                >
                  {activeUsers.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({workloadMap[u._id] || 0} tâche
                      {workloadMap[u._id] !== 1 ? "s" : ""})
                    </option>
                  ))}
                </SimpleSelect>
                {/* ← MESSAGE ERREUR */}
                {errors.assignee && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {errors.assignee}
                  </p>
                )}
              </div>

              {/* Préfixe */}
              <div className="space-y-2">
                <Label>Préfixe du titre</Label>
                <Input
                  value={formBulk.titlePrefix}
                  onChange={(e) =>
                    setFormBulk({ ...formBulk, titlePrefix: e.target.value })
                  }
                  placeholder="Ex: Traiter, Analyser..."
                  className="bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Priorité</Label>
                  <SimpleSelect
                    value={formBulk.priority}
                    onChange={(v) => setFormBulk({ ...formBulk, priority: v })}
                  >
                    <option value="high">Haute</option>
                    <option value="medium">Moyenne</option>
                    <option value="low">Basse</option>
                  </SimpleSelect>
                </div>

                {/* Date limite bulk */}
                <div className="space-y-2">
                  <Label>Date limite</Label>
                  <Input
                    type="date"
                    value={formBulk.deadline}
                    onChange={(e) => {
                      setFormBulk({ ...formBulk, deadline: e.target.value });
                      if (errors.deadline)
                        setErrors((e) => ({ ...e, deadline: "" }));
                    }}
                    className={cn(
                      "bg-white",
                      errors.deadline && "border-red-500 focus:ring-red-500",
                    )}
                  />
                  {/* ← MESSAGE ERREUR */}
                  {errors.deadline && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> {errors.deadline}
                    </p>
                  )}
                </div>
              </div>

              {formBulk.assignee && formBulk.avis && formBulk.quantite && (
                <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg text-xs text-foreground">
                  <span className="font-semibold">Résumé :</span> Assigner{" "}
                  <span className="font-semibold text-primary">
                    {formBulk.quantite}
                  </span>{" "}
                  appels de type{" "}
                  <span className="font-semibold text-primary">
                    "{formBulk.avis}"
                  </span>{" "}
                  à{" "}
                  <span className="font-semibold text-primary">
                    {activeUsers.find((u) => u._id === formBulk.assignee)
                      ?.name || "—"}
                  </span>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button
              onClick={
                mode === "bulk" && !editingTask
                  ? handleSaveBulk
                  : handleSaveSingle
              }
              disabled={saving}
            >
              {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              {editingTask ? (
                <>
                  <Save className="w-4 h-4 mr-1" /> Enregistrer
                </>
              ) : mode === "bulk" ? (
                <>
                  <Layers className="w-4 h-4 mr-1" /> Assigner le lot
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-1" /> Attribuer
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Taches;
