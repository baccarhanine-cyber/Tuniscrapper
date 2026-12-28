import { useState, useEffect } from "react";
import DashboardLayout from "./ui/DashboardLayout";
import { User, Calendar, Flag, CheckCircle2, Loader2 } from "lucide-react";
import { Badge } from "./ui/Badge";
import { toast } from "./ui/use-toast";
import { getAllTasks, toggleTaskStatus } from "../Services/ApiTaches";

//configuration priorité kol label couleur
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

//tranforme date mongo lel format francais
const fmt = (d) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");

//composant principale
const MesTaches = () => {
  const [tasks, setTasks] = useState([]);
  //affichi spinner pendant chargement
  const [loading, setLoading] = useState(true);
  // Récupère l'employé connecté depuis le localStorage (stocké au login)
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

  //chargement initiale
  useEffect(() => {
    const load = async () => {
      try {
        const res = await getAllTasks();
        // Le backend filtre déjà côté serveur (employé voit seulement ses tâches)
        setTasks(res.data.tasks || res.data);
      } catch (err) {
        toast({
          title: "Erreur chargement",
          description: err.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  //fonction appel ki nenzel boutonn ta3 done
  const handleToggle = async (task) => {
    try {
      const res = await toggleTaskStatus(task._id, task.status);
      const updated = res.data.task;
      //evite rechargement complet
      setTasks((prev) => prev.map((t) => (t._id === task._id ? updated : t)));
    } catch (err) {
      toast({
        title: "Erreur",
        description: err.response?.data?.message || err.message,
        variant: "destructive",
      });
    }
  };

  //calcule stat
  //nombre todo
  const todo = tasks.filter((t) => t.status === "todo").length;
  //nombre done
  const done = tasks.filter((t) => t.status === "done").length;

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
          <h1 className="text-2xl font-bold text-foreground">Mes Tâches</h1>
          <p className="text-muted-foreground mt-1">
            Consultez et gérez vos tâches assignées
          </p>
        </div>
      </div>

      {/* Carte employé */}
      <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 mb-4">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <User className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">
            {currentUser.name || "Employé"}
          </h3>
          <p className="text-xs text-muted-foreground">
            {todo} à faire · {done} terminée(s)
          </p>
        </div>
        {/* Barre de progression */}
        {tasks.length > 0 && (
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {Math.round((done / tasks.length) * 100)}%
            </span>
            <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all"
                //tatla3 5adhra bel progress
                style={{ width: `${(done / tasks.length) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Liste des tâches */}
      <div className="space-y-2">
        {tasks.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Aucune tâche assignée</p>
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task._id}
              className={`bg-card border rounded-xl p-4 flex items-center gap-4 transition-all ${
                task.status === "done"
                  ? "border-green-200 bg-green-50/30"
                  : "border-border"
              }`}
            >
              {/* Bouton toggle */}
              <button
                onClick={() => handleToggle(task)}
                className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
                  task.status === "done"
                    ? "bg-green-500 border-green-500 text-white"
                    : "border-muted-foreground/30 hover:border-primary"
                }`}
                title={
                  task.status === "done"
                    ? "Marquer comme à faire"
                    : "Marquer comme terminé"
                }
              >
                {task.status === "done" && <CheckCircle2 className="w-4 h-4" />}
              </button>

              {/* Infos */}
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium ${task.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}
                >
                  {task.title}
                </p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-primary font-medium">
                    {task.appelOffre?.référence}
                  </span>
                  <span className="text-xs text-muted-foreground truncate">
                    {task.appelOffre?.titre}
                  </span>
                </div>
              </div>

              {/* Meta */}
              <div className="flex items-center gap-3 shrink-0">
                <Badge
                  variant="outline"
                  className={`text-[10px] ${priorityConfig[task.priority].class}`}
                >
                  <Flag className="w-3 h-3 mr-1" />
                  {priorityConfig[task.priority].label}
                </Badge>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> {fmt(task.deadline)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
};

export default MesTaches;
