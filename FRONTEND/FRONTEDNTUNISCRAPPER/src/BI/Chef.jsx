import { useRef, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Doughnut, Bar } from "react-chartjs-2";
import {
  Users,
  PieChart,
  ListChecks,
  Clock,
  RefreshCw,
  AlertCircle,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import DashboardLayout from "../components/ui/DashboardLayout";
import KpiCard from "../components/ui/KpiCard";
import { Button } from "../components/ui/button";
import { useKpi } from "../Services/UserKpi";
import {
  getCategories,
  getTasks,
  getPerformance,
  getProgressionTaches,
  getDelaiAO,
} from "../Services/ApiKPI";
import { getAllUsers } from "../Services/ApiUser";
import { getAllTasks } from "../Services/ApiTaches";
import {
  exportElementToPdf,
  exportSheetsToExcel,
} from "../utils/dashboardExport";

// Enregistre les modules Chart.js nécessaires
// pour les graphiques du dashboard chef.
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

// Fonctions utilitaires pour :
// arrondir les valeurs, tronquer le texte et normaliser les rôles.
const round = (v, d = 1) =>
  v == null || isNaN(+v) ? 0 : +Number(v).toFixed(d);
const trunc = (s = "", n = 34) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const norm = (r = "") =>
  r
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const COLORS = [
  "#2563eb",
  "#0891b2",
  "#7c3aed",
  "#f59e0b",
  "#10b981",
  "#ef4444",
  "#64748b",
  "#ec4899",
];
const BASE_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: "top", labels: { usePointStyle: true, boxWidth: 8 } },
  },
};

// Composants visuels réutilisables pour les états du dashboard :
// chargement, erreur, vide et statut temps réel.
const Skeleton = () => (
  <div className="h-28 animate-pulse rounded-xl border border-border bg-muted/40" />
);
const ChartSkel = () => (
  <div className="flex h-72 items-center justify-center rounded-xl border border-border bg-card">
    <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
  </div>
);
const ErrBadge = ({ msg }) => (
  <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
    <AlertCircle className="h-4 w-4 shrink-0" />
    Erreur : {msg}
  </div>
);
const Empty = ({ text }) => (
  <p className="py-10 text-center text-sm text-muted-foreground">{text}</p>
);
const LiveBadge = ({ loading }) => (
  <span className="ml-auto flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
    {loading ? (
      <RefreshCw className="h-3 w-3 animate-spin" />
    ) : (
      <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
    )}
    Temps réel · 30s
  </span>
);

// Carte générique utilisée pour encadrer chaque bloc graphique.
const Card = ({ title, subtitle, badge, children, wide }) => (
  <div
    className={`rounded-xl border border-border bg-card p-5 shadow-sm${wide ? " lg:col-span-2" : ""}`}
  >
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h2 className="text-base font-semibold text-card-foreground">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {badge && (
        <div className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
          {badge}
        </div>
      )}
    </div>
    {children}
  </div>
);

// Composant principal du tableau de bord du chef de projet.
export default function ChefDashboard() {
  // Référence du conteneur principal pour l'export PDF.
  const dashRef = useRef(null);
  // États locaux pour suivre les exports en cours.
  const [pdfBusy, setPdfBusy] = useState(false);
  const [xlsBusy, setXlsBusy] = useState(false);

  // Étape 1 : récupération des différentes données métier via `useKpi`.
  const users = useKpi(getAllUsers, 30_000);
  const cats = useKpi(getCategories, 30_000);
  const tasks = useKpi(getTasks, 30_000);
  const perf = useKpi(getPerformance, 30_000);
  const prog = useKpi(getProgressionTaches, 30_000);
  const delaiAO = useKpi(getDelaiAO, 30_000);
  const taskDetails = useKpi(getAllTasks, 30_000);

  // Indicateur global de chargement pour le badge "Temps réel".
  const anyLoading = [
    users,
    cats,
    tasks,
    perf,
    prog,
    delaiAO,
    taskDetails,
  ].some((k) => k.loading);

  // Étape 2 : préparation des données dérivées pour les KPI et graphiques.
  const userList = Array.isArray(users.data?.users) ? users.data.users : [];
  const usersTotal = userList.length;
  const actifs = userList.filter((u) => u.isActive).length;
  const inactifs = usersTotal - actifs;
  const employees = userList.filter((u) => norm(u.role) === "employe");

  // Préparation des catégories pour le graphique circulaire.
  const sectorRaw = Object.entries(cats.data?.repartition ?? {})
    .filter(([l, v]) => l && +v > 0)
    .sort(([, a], [, b]) => +b - +a);
  const top6 = sectorRaw.slice(0, 6);
  const others = sectorRaw.slice(6).reduce((s, [, v]) => s + +v, 0);
  const sectors = others ? [...top6, ["Autres", others]] : top6;
  const catLabels = sectors.map(([l]) => trunc(l, 28));
  const catValues = sectors.map(([, v]) => +v);
  const catTotal = catValues.reduce((s, v) => s + v, 0);

  // Sélection des projets les plus significatifs pour le suivi de progression.
  const projects = (prog.data?.par_projet ?? [])
    .filter((p) => p?.projet)
    .map((p) => ({
      ...p,
      est: round(p.duree_estimee),
      act: round(p.duree_actuelle),
      lbl: trunc(p.projet, 42),
    }))
    .sort((a, b) => b.est - a.est)
    .slice(0, 6);

  // Série mensuelle du délai moyen de traitement des appels d'offres.
  const delaiLabels = delaiAO.data?.mensuel?.map((m) => m.mois) ?? [];
  const delaiValues = delaiAO.data?.mensuel?.map((m) => m.delai_moyen_j) ?? [];

  // Construction d'un tableau de performance par employé.
  // Si l'API dédiée ne renvoie rien, on calcule un fallback à partir des tâches.
  const taskList = Array.isArray(taskDetails.data?.tasks)
    ? taskDetails.data.tasks
    : Array.isArray(taskDetails.data)
      ? taskDetails.data
      : [];

  const now = new Date();
  const perfMap = new Map(
    employees.map((u) => [
      u.name,
      { user: u.name, total: 0, done: 0, retards: 0 },
    ]),
  );
  taskList.forEach((t) => {
    const name = t.assignee?.name || t.assignee?.fullName;
    if (!name) return;
    const e = perfMap.get(name) || {
      user: name,
      total: 0,
      done: 0,
      retards: 0,
    };
    e.total++;
    if (t.status === "done") {
      e.done++;
      if (
        t.deadline &&
        t.updatedAt &&
        new Date(t.updatedAt) > new Date(t.deadline)
      )
        e.retards++;
    } else {
      if (t.deadline && new Date(t.deadline) < now) e.retards++;
    }
    perfMap.set(name, e);
  });

  const fallback = [...perfMap.values()]
    .filter((e) => e.total > 0)
    .map((e) => ({
      ...e,
      taux_retard: e.done > 0 ? round((e.retards / e.done) * 100) : 0,
    }))
    .sort((a, b) => b.taux_retard - a.taux_retard || b.total - a.total);

  const apiPerf = Array.isArray(perf.data?.performance)
    ? perf.data.performance.filter((e) => e?.user)
    : [];
  const perfEntries = apiPerf.length > 0 ? apiPerf : fallback;

  // Étape 3 : export du dashboard en PDF.
  const handlePdf = async () => {
    try {
      setPdfBusy(true);
      await exportElementToPdf(dashRef.current, "dashboard-chef.pdf");
    } finally {
      setPdfBusy(false);
    }
  };

  // Étape 4 : export des indicateurs en plusieurs feuilles Excel.
  const handleExcel = () => {
    try {
      setXlsBusy(true);
      exportSheetsToExcel(
        [
          {
            name: "Resume",
            data: [
              { kpi: "Utilisateurs", valeur: usersTotal },
              {
                kpi: "Categories IA couvertes",
                valeur: cats.data?.taux_categories_couvertes_pct ?? 0,
              },
              {
                kpi: "Completion taches",
                valeur: tasks.data?.taux_completion_pct ?? 0,
              },
              {
                kpi: "Delai moyen AO (j)",
                valeur: delaiAO.data?.delai_moyen_j ?? 0,
              },
            ],
          },
          {
            name: "Utilisateurs",
            data: [
              { statut: "Actifs", nombre: actifs },
              { statut: "Inactifs", nombre: inactifs },
            ],
          },
          {
            name: "Categories",
            data: sectors.map(([l, v]) => ({ secteur: l, nombre: v })),
          },
          {
            name: "Progression",
            data: projects.map((p) => ({
              projet: p.projet,
              duree_estimee_j: p.est,
              duree_actuelle_j: p.act,
            })),
          },
          {
            name: "DelaiAO",
            data: (delaiAO.data?.mensuel ?? []).map((m) => ({
              mois: m.mois,
              delai_moyen_j: m.delai_moyen_j,
            })),
          },
          {
            name: "Performance",
            data: perfEntries.map((e) => ({
              employe: e.user,
              total_taches: e.total ?? 0,
              taches_terminees: e.done ?? e.total ?? 0,
              retards: e.retards ?? 0,
              taux_retard: round(e.taux_retard),
            })),
          },
        ],
        "dashboard-chef.xlsx",
      );
    } finally {
      setXlsBusy(false);
    }
  };

  // Étape 5 : rendu du dashboard avec les KPI et les graphiques.
  return (
    <DashboardLayout>
      {/* Actions d'export du dashboard */}
      <div className="mb-6 flex flex-wrap justify-end gap-3">
        <Button onClick={handlePdf} disabled={pdfBusy}>
          <Download className="h-4 w-4" />
          {pdfBusy ? "Export PDF…" : "Exporter PDF"}
        </Button>
        <Button variant="outline" onClick={handleExcel} disabled={xlsBusy}>
          <FileSpreadsheet className="h-4 w-4" />
          {xlsBusy ? "Export Excel…" : "Exporter Excel"}
        </Button>
      </div>

      <div ref={dashRef}>
        {/* En-tête principal avec l'état global du système */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Tableau de bord
            </h1>
            <p className="text-sm text-muted-foreground">
              Chef de projet — suivi global
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded-full border bg-muted/50 px-2 py-1 text-xs text-muted-foreground">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
              Système actif
            </span>
            <LiveBadge loading={anyLoading} />
          </div>
        </div>

        {/* Ligne des KPI avec gestion des états chargement, erreur et succès */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {users.loading ? (
            <Skeleton />
          ) : users.error ? (
            <ErrBadge msg={users.error} />
          ) : (
            <KpiCard
              title="Utilisateurs" //titre du kpi
              value={usersTotal || "—"} //valeur
              subtitle={`${actifs} actif(s) · ${inactifs} inactif(s)`} //sous informations
              icon={<Users className="h-5 w-5" />} //icone
            />
          )}
          {cats.loading ? (
            <Skeleton />
          ) : cats.error ? (
            <ErrBadge msg={cats.error} />
          ) : (
            <KpiCard
              title="Catégories IA couvertes"
              value={
                cats.data?.taux_categories_couvertes_pct != null
                  ? `${round(cats.data.taux_categories_couvertes_pct)}%`
                  : "—"
              }
              subtitle="38 secteur(s) détecté(s)"
              icon={<PieChart className="h-5 w-5" />}
            />
          )}
          {tasks.loading ? (
            <Skeleton />
          ) : tasks.error ? (
            <ErrBadge msg={tasks.error} />
          ) : (
            <KpiCard
              title="Complétion des tâches"
              value={
                tasks.data?.taux_completion_pct != null
                  ? `${round(tasks.data.taux_completion_pct)}%`
                  : "—"
              }
              subtitle={`${tasks.data?.done ?? 0} terminée(s) / ${tasks.data?.total ?? 0}`}
              icon={<ListChecks className="h-5 w-5" />}
            />
          )}
          {delaiAO.loading ? (
            <Skeleton />
          ) : delaiAO.error ? (
            <ErrBadge msg={delaiAO.error} />
          ) : (
            <KpiCard
              title="Délai moyen AO"
              value={
                delaiAO.data?.delai_moyen_j != null
                  ? `${round(delaiAO.data.delai_moyen_j, 2)}j`
                  : "—"
              }
              subtitle="Temps moyen de traitement AO"
              icon={<Clock className="h-5 w-5" />}
            />
          )}
        </div>

        {/* Grille principale des graphiques d'analyse */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Comparaison entre comptes actifs et inactifs */}
          <Card
            title="Comptes actifs vs inactifs"
            badge={`${usersTotal} compte(s)`}
          >
            {users.loading ? (
              <ChartSkel />
            ) : users.error ? (
              <ErrBadge msg={users.error} />
            ) : (
              // Histogramme des comptes actifs vs inactifs.
              <div className="h-72">
                <Bar
                  data={{
                    labels: ["Actifs", "Inactifs"],
                    datasets: [
                      {
                        label: "Actifs",
                        data: [actifs, null],
                        backgroundColor: ["#10b981"],
                        borderRadius: 14,
                        maxBarThickness: 72,
                      },
                      {
                        label: "Inactifs",
                        data: [null, inactifs],
                        backgroundColor: ["rgb(225, 19, 19)"],
                        borderRadius: 14,
                        maxBarThickness: 72,
                      },
                    ],
                  }}
                  options={{
                    ...BASE_OPTS,
                    plugins: {
                      ...BASE_OPTS.plugins,
                      legend: { display: true },
                    },
                    scales: {
                      x: { grid: { display: false } },
                      y: { beginAtZero: true, ticks: { precision: 0 } },
                    },
                  }}
                />
              </div>
            )}
          </Card>
          {/* Répartition des appels d'offres par secteur */}
          <Card
            title="Répartition des catégories par secteur"
            badge={`${catTotal} AO classé(s)`}
          >
            {cats.loading ? (
              <ChartSkel />
            ) : cats.error ? (
              <ErrBadge msg={cats.error} />
            ) : catLabels.length === 0 ? (
              <Empty text="Aucun secteur disponible" />
            ) : (
              // Doughnut + légende détaillée des catégories principales.
              <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-center">
                <div className="mx-auto h-60 w-60">
                  <Doughnut
                    data={{
                      labels: catLabels,
                      datasets: [
                        {
                          data: catValues,
                          backgroundColor: COLORS.slice(0, catLabels.length),
                          borderColor: "#ffffff",
                          borderWidth: 3,
                          hoverOffset: 6,
                        },
                      ],
                    }}
                    options={{
                      ...BASE_OPTS,
                      plugins: {
                        ...BASE_OPTS.plugins,
                        legend: { display: false },
                      },
                      cutout: "62%",
                    }}
                  />
                </div>
                <div className="space-y-3">
                  {sectors.map(([label, value], i) => (
                    <div
                      key={label}
                      className="rounded-lg border border-border/70 bg-muted/30 p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: COLORS[i] }}
                          />
                          <span className="truncate text-sm font-medium text-foreground">
                            {label}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {value} (
                          {catTotal > 0 ? round((+value / catTotal) * 100) : 0}
                          %)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
          {/* Suivi comparatif entre durée estimée et durée actuelle par projet */}
          <Card
            title="Progression des tâches par projet"
            subtitle="Vue compacte des 6 projets les plus longs"
            badge={`${projects.length} projet(s)`}
          >
            {prog.loading ? (
              <ChartSkel />
            ) : prog.error ? (
              <ErrBadge msg={prog.error} />
            ) : projects.length === 0 ? (
              <Empty text="Aucune progression disponible" />
            ) : (
              // Histogramme horizontal pour comparer les durées par projet.
              <div className="h-[360px]">
                <Bar
                  data={{
                    labels: projects.map((p) => p.lbl),
                    datasets: [
                      {
                        label: "Estimé (j)",
                        data: projects.map((p) => p.est),
                        backgroundColor: "#2563eb",
                        borderRadius: 10,
                        barThickness: 14,
                      },
                      {
                        label: "Actuel (j)",
                        data: projects.map((p) => p.act),
                        backgroundColor: "#10b981",
                        borderRadius: 10,
                        barThickness: 14,
                      },
                    ],
                  }}
                  options={{
                    ...BASE_OPTS,
                    indexAxis: "x",
                    scales: {
                      x: {
                        beginAtZero: true,
                        ticks: { callback: (v) => `${v} j` },
                      },
                      y: { grid: { display: false } },
                    },
                  }}
                />
              </div>
            )}
          </Card>
          {/* Cartes de synthèse de performance pour chaque employé */}
          <Card
            title="Performance des employés"
            badge={`${perfEntries.length} employé(s)`}
          >
            {perf.loading && taskDetails.loading ? (
              <ChartSkel />
            ) : perf.error && taskDetails.error ? (
              <ErrBadge msg={perf.error || taskDetails.error} />
            ) : perfEntries.length === 0 ? (
              <Empty text="Aucune tâche employé disponible" />
            ) : (
              <div className="h-[360px]">
                <Bar
                  data={{
                    labels: perfEntries.map((e) => e.user),
                    datasets: [
                      {
                        label: "À temps (%)",
                        data: perfEntries.map((e) => {
                          const done = e.done ?? e.total ?? 0;
                          const retards = e.retards ?? 0;
                          return done > 0
                            ? round(((done - retards) / done) * 100)
                            : 0;
                        }),
                        backgroundColor: "rgba(180, 235, 220, 0.6)", // vert menthe pastel
                        borderColor: "rgb(60, 180, 150)",
                        borderWidth: 1.5,
                        borderRadius: 6,
                        maxBarThickness: 80,
                        barPercentage: 0.6,
                        categoryPercentage: 0.6,
                      },
                      {
                        label: "En retard (%)",
                        data: perfEntries.map((e) => round(e.taux_retard)),
                        backgroundColor: "rgba(255, 182, 193, 0.6)", // rose pastel
                        borderColor: "rgb(255, 100, 130)",
                        borderWidth: 1.5,
                        borderRadius: 6,
                        maxBarThickness: 80,
                        barPercentage: 0.6,
                        categoryPercentage: 0.6,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: true,
                        position: "top",
                        labels: { usePointStyle: true, boxWidth: 8 },
                      },
                      tooltip: {
                        callbacks: {
                          label: (ctx) => {
                            const e = perfEntries[ctx.dataIndex];
                            const done = e.done ?? e.total ?? 0;
                            const retards = e.retards ?? 0;
                            const aTemps = done - retards;
                            if (ctx.dataset.label === "À temps (%)") {
                              return [
                                ` À temps : ${round(ctx.parsed.y)} %`,
                                ` Tâches : ${aTemps} sur ${done} terminée(s)`,
                              ];
                            }
                            return [
                              ` En retard : ${round(e.taux_retard)} %`,
                              ` Retards : ${retards} sur ${done} terminée(s)`,
                              ` Total assigné : ${e.total ?? 0}`,
                            ];
                          },
                        },
                      },
                    },
                    scales: {
                      x: {
                        grid: { display: false },
                        ticks: { maxRotation: 0 },
                      },
                      y: {
                        beginAtZero: true,
                        max: 100,
                        grid: { color: "rgba(0,0,0,0.05)" },
                        ticks: { callback: (v) => `${v} %` },
                      },
                    },
                  }}
                />
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
