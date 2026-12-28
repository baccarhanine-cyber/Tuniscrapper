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
import { Line, Bar, Doughnut } from "react-chartjs-2";
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import DashboardLayout from "../components/ui/DashboardLayout";
import KpiCard from "../components/ui/KpiCard";
import { Button } from "../components/ui/button";
import {
  CheckCircle,
  Clock,
  BarChart3,
  RefreshCw,
  AlertCircle,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import { useKpi } from "../Services/UserKpi";
import {
  getValidation,
  getDelaiValidation,
  getTempsEleve,
  getStatutsAO,
} from "../Services/ApiKPI";
import { getMe } from "../Services/ApiUser";
import {
  exportElementToPdf,
  exportSheetsToExcel,
} from "../utils/dashboardExport";

// Enregistre les modules Chart.js nécessaires
// pour les graphiques du dashboard employé.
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

// Fonctions utilitaires pour arrondir, tronquer,
// vérifier des valeurs positives et lire le bon délai.
const round = (v, d = 1) =>
  v == null || isNaN(+v) ? 0 : +Number(v).toFixed(d);
const trunc = (s = "", n = 36) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const hasPos = (arr = []) => arr.some((v) => +v > 0);
const getDelai = (item) => item?.delai_moyen_h ?? item?.delai_moyen_s ?? null;

const COLORS = [
  "#2563eb",
  "#10b981",
  "#f59e0b",
  "#7c3aed",
  "#ef4444",
  "#06b6d4",
];
const BASE_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: "top", labels: { usePointStyle: true, boxWidth: 8 } },
  },
};

// Composants visuels réutilisables pour les états du dashboard :
// chargement, erreur, vide et indicateur temps réel.
const Skeleton = () => (
  <div className="h-28 animate-pulse rounded-xl border border-border bg-muted/40" />
);
const ChartSkel = () => (
  <div className="flex h-72 items-center justify-center rounded-xl border border-border bg-card">
    <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
  </div>
);
const ErrBadge = ({ msg }) => (
  <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600 dark:border-red-800 dark:bg-red-950">
    <AlertCircle className="h-4 w-4 shrink-0" />
    Erreur : {msg}
  </div>
);
const Empty = ({ text }) => (
  <p className="py-10 text-center text-sm text-muted-foreground">{text}</p>
);
const LiveBadge = ({ loading, sec }) => (
  <span className="ml-auto flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
    {loading ? (
      <RefreshCw className="h-3 w-3 animate-spin" />
    ) : (
      <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
    )}
    Temps réel · {sec}s
  </span>
);

const Card = ({ title, subtitle, badge, children, className = "" }) => (
  <div
    className={`rounded-xl border border-border bg-card p-5 shadow-sm ${className}`}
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

// Composant principal du tableau de bord employé.
export default function EmployeDashboard() {
  // Intervalle de rafraîchissement plus court pour un suivi quasi temps réel.
  const INTERVAL = 5000;

  const statutsAO = useKpi(getStatutsAO, INTERVAL);

  // Référence du conteneur principal pour l'export PDF.
  const dashRef = useRef(null);
  // Informations de l'utilisateur connecté.
  const [userName, setUserName] = useState("Employé");
  const [userId, setUserId] = useState(null);
  // États locaux pour suivre les exports en cours.
  const [pdfBusy, setPdfBusy] = useState(false);
  const [xlsBusy, setXlsBusy] = useState(false);
  const [statutFilter, setStatutFilter] = useState("all");

  // Étape 1 : récupérer l'utilisateur connecté.
  // On lit d'abord le localStorage, puis on synchronise avec l'API.
  useEffect(() => {
    const local = JSON.parse(localStorage.getItem("user") || "null");
    if (local?._id) {
      setUserId(local._id);
      setUserName(local.name || "Employé");
    }
    getMe()
      .then((res) => {
        const u = res.data?.user || res.data;
        if (u?._id) {
          setUserId(u._id);
          setUserName(u.name || "Employé");
          localStorage.setItem("user", JSON.stringify(u));
        }
      })
      .catch(console.error);
  }, []);

  // Étape 2 : chargement des KPI personnels de l'employé.
  const validation = useKpi(getValidation, INTERVAL);
  const delaiVal = useKpi(getDelaiValidation, INTERVAL);
  const getTempsFn = useCallback(
    () =>
      userId
        ? getTempsEleve(userId)
        : Promise.resolve({ data: { mois: [], par_projet: [] } }),
    [userId],
  );
  const temps = useKpi(getTempsFn, INTERVAL);

  // Indicateur global pour le badge de rafraîchissement.
  const anyLoading = [validation, delaiVal, temps, statutsAO].some(
    (k) => k.loading,
  );

  // Étape 3 : préparation des données dérivées pour les KPI et graphiques.
  const valLabels = validation.data?.mensuel?.map((m) => m.mois) ?? [];
  const valValues = validation.data?.mensuel?.map((m) => round(m.taux)) ?? [];
  const hasVal =
    (validation.data?.total_validations ?? 0) > 0 || hasPos(valValues);

  // Préparation des données liées aux délais de validation.
  const delaiLabels = delaiVal.data?.mensuel?.map((m) => m.mois) ?? [];
  const delaiValues =
    delaiVal.data?.mensuel?.map((m) => round(getDelai(m), 2)) ?? [];
  const delaiMoyen = getDelai(delaiVal.data);
  const delaiUnit = delaiVal.data?.delai_moyen_h != null ? "h" : "s";
  const hasDelai =
    (delaiMoyen != null && +delaiMoyen > 0) || hasPos(delaiValues);

  // Préparation des projets à afficher dans le graphique de temps élevé.
  const myTodo = temps.data?.todo ?? 0;
  const myDone = temps.data?.done ?? 0;
  const myTotal = temps.data?.total ?? 0;
  const taches = (temps.data?.taches ?? []).slice(0, 8);
  const hasTemps = taches.length > 0;
  //filtrage progression
  const filteredTaches = useMemo(() => {
    if (statutFilter === "all") return taches;

    return taches.filter((t) => {
      switch (statutFilter) {
        case "Estimé (h)":
          return t.estime > 0;

        case "Actuel — En cours":
          return t.status !== "done";

        case "Actuel — En retard":
          return t.status === "done" && t.actuel > t.estime;

        case "Actuel — Terminé":
          return t.status === "done" && t.actuel <= t.estime;

        default:
          return true;
      }
    });
  }, [statutFilter, taches]);

  // Étape 4 : export du dashboard en PDF.
  const handlePdf = async () => {
    try {
      setPdfBusy(true);
      await exportElementToPdf(dashRef.current, "dashboard-employe.pdf");
    } finally {
      setPdfBusy(false);
    }
  };

  // Étape 5 : export des indicateurs sous forme de feuilles Excel.
  const handleExcel = () => {
    try {
      setXlsBusy(true);
      exportSheetsToExcel(
        [
          {
            name: "Resume",
            data: [
              {
                kpi: "Validations sans correction",
                valeur: hasVal
                  ? (validation.data?.taux_validation_sans_correction_pct ?? 0)
                  : 0,
              },
              {
                kpi: `Delai moyen (${delaiUnit})`,
                valeur: hasDelai ? (delaiMoyen ?? 0) : 0,
              },
              {
                kpi: "Taches suivies",
                valeur: hasTemps ? taches.length : 0,
              },
            ],
          },
          {
            name: "Validations",
            data: (validation.data?.mensuel ?? []).map((m) => ({
              mois: m.mois,
              taux: round(m.taux),
            })),
          },
          {
            name: "Delais",
            data: (delaiVal.data?.mensuel ?? []).map((m) => ({
              mois: m.mois,
              [`delai_moyen_${delaiUnit}`]: round(getDelai(m), 2),
            })),
          },
          {
            name: "Taches",
            data: taches.map((t) => ({
              titre: t.titre || t.projet || "",
              estime_h: round(t.estime, 2),
              actuel_h: round(t.actuel, 2),
              statut:
                t.status === "done"
                  ? t.actuel > t.estime
                    ? "Terminé — En retard"
                    : "Terminé"
                  : "En cours",
            })),
          },
        ],
        "dashboard-employe.xlsx",
      );
    } finally {
      setXlsBusy(false);
    }
  };

  // Étape 6 : rendu de l'interface employé.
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
        {/* En-tête personnalisé avec le nom de l'utilisateur */}
        <div className="mb-6 rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-foreground">
                Bonjour, {userName}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Votre tableau de bord personnalisé
              </p>
            </div>
            <LiveBadge loading={anyLoading} sec={INTERVAL / 1000} />
          </div>
        </div>

        {/* Cartes KPI avec gestion des états chargement, erreur et succès */}
        <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {validation.loading ? (
            <Skeleton />
          ) : validation.error ? (
            <ErrBadge msg={validation.error} />
          ) : (
            <KpiCard
              title="Validations sans correction"
              icon={<CheckCircle className="h-5 w-5" />}
              value={
                hasVal &&
                validation.data?.taux_validation_sans_correction_pct != null
                  ? `${round(validation.data.taux_validation_sans_correction_pct, 2)}%`
                  : "0%"
              }
              subtitle={`${validation.data?.sans_correction ?? 0} validation(s) propres`}
            />
          )}
          {delaiVal.loading ? (
            <Skeleton />
          ) : delaiVal.error ? (
            <ErrBadge msg={delaiVal.error} />
          ) : (
            <KpiCard
              title="Délai moyen de validation"
              icon={<Clock className="h-5 w-5" />}
              value={
                hasDelai && delaiMoyen != null
                  ? `${round(delaiMoyen, 2)} ${delaiUnit}`
                  : `0 ${delaiUnit}`
              }
              subtitle="Temps moyen pour valider un item"
            />
          )}
          {temps.loading ? (
            <Skeleton />
          ) : temps.error ? (
            <ErrBadge msg={temps.error} />
          ) : (
            <KpiCard
              title="Taches a faire"
              icon={<BarChart3 className="h-5 w-5" />}
              value={myTodo}
              subtitle={`${myDone} terminée(s) · ${myTotal} total ce mois`}
            />
          )}
        </div>

        {/* Deux graphiques principaux : validations et délai moyen */}
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <Card
            title="Statuts des appels d'offres"
            subtitle="Répartition par statut"
            badge={`${statutsAO.data?.total ?? 0} AO`}
          >
            {statutsAO.loading ? (
              <ChartSkel />
            ) : statutsAO.error ? (
              <ErrBadge msg={statutsAO.error} />
            ) : !statutsAO.data?.total ? (
              <Empty text="Aucun appel d'offre disponible" />
            ) : (
              <div className="flex flex-col items-center gap-4 py-2">
                {/* Donut chart */}
                <div className="h-64 w-64">
                  <Doughnut
                    data={{
                      labels: ["Validés", "Actifs", "Expirés"],
                      datasets: [
                        {
                          data: [
                            statutsAO.data.valide ?? 0,
                            statutsAO.data.actif ?? 0,
                            statutsAO.data.expire ?? 0,
                          ],
                          backgroundColor: [
                            "rgba(34, 197, 94, 0.7)", // vert  — validé
                            "rgba(59, 130, 246, 0.7)", // bleu  — actif
                            "rgba(251, 146, 60, 0.7)", // orange — expiré
                          ],
                          borderColor: [
                            "rgb(34, 197, 94)",
                            "rgb(59, 130, 246)",
                            "rgb(194, 72, 16)",
                          ],
                          borderWidth: 2,
                          hoverOffset: 8,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      cutout: "58%",
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          callbacks: {
                            label: (ctx) => {
                              const total = statutsAO.data.total;
                              const val = ctx.parsed;
                              const pct =
                                total > 0 ? round((val / total) * 100) : 0;
                              return ` ${ctx.label} : ${val} (${pct}%)`;
                            },
                          },
                        },
                      },
                    }}
                  />
                </div>

                {/* Légende */}
                <div className="flex w-full flex-col gap-2">
                  {[
                    {
                      label: "Validés",
                      value: statutsAO.data.valide ?? 0,
                      color: "bg-green-500",
                    },
                    {
                      label: "Actifs",
                      value: statutsAO.data.actif ?? 0,
                      color: "bg-blue-500",
                    },
                    {
                      label: "Expirés",
                      value: statutsAO.data.expire ?? 0,
                      color: "bg-orange-400",
                    },
                  ].map(({ label, value, color }) => (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`h-3 w-3 rounded-full ${color}`} />
                        <span className="text-sm font-medium">{label}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {value}{" "}
                        <span className="text-xs">
                          (
                          {statutsAO.data.total > 0
                            ? round((value / statutsAO.data.total) * 100)
                            : 0}
                          %)
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
          <Card
            title="Délai moyen par mois"
            subtitle={delaiUnit === "h" ? "En heures" : "En secondes"}
          >
            {delaiVal.loading ? (
              <ChartSkel />
            ) : delaiVal.error ? (
              <ErrBadge msg={delaiVal.error} />
            ) : !hasDelai || delaiLabels.length === 0 ? (
              <Empty text="Aucune donnée de délai disponible" />
            ) : (
              // Histogramme mensuel du délai moyen de validation.
              <div className="h-[340px]">
                <Bar
                  data={{
                    labels: delaiLabels,
                    datasets: [
                      {
                        label: "Délai moyen",
                        data: delaiValues,
                        backgroundColor: "#f59e0b",
                        borderRadius: 12,
                        maxBarThickness: 52,
                      },
                    ],
                  }}
                  options={{
                    ...BASE_OPTS,
                    plugins: { legend: { display: false } },
                    scales: {
                      y: { ticks: { callback: (v) => `${v} ${delaiUnit}` } },
                    },
                  }}
                />
              </div>
            )}
          </Card>
        </div>

        {/* Analyse des projets où le temps passé est le plus élevé */}
        <Card
          title="Progression des tâches ce mois"
          subtitle="Temps estimé vs temps actuel par tâche"
          badge={`${myTotal} tâche(s)`}
          className="mt-6"
        >
          <select
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 shadow-sm"
            value={statutFilter}
            onChange={(e) => setStatutFilter(e.target.value)}
          >
            <option value="all">Tous les statuts</option>
            <option value="Estimé (h)">Estimé (h)</option>
            <option value="Actuel — En cours">Actuel — En cours</option>
            <option value="Actuel — En retard">Actuel — En retard</option>
            <option value="Actuel — Terminé">Actuel — Terminé</option>
          </select>
          {temps.loading ? (
            <ChartSkel />
          ) : temps.error ? (
            <ErrBadge msg={temps.error} />
          ) : !hasTemps ? (
            <Empty text="Aucune tâche ce mois" />
          ) : (
            <div style={{ height: Math.max(taches.length * 40 + 80, 300) }}>
              <Bar
                data={{
                  labels: filteredTaches.map((t) =>
                    trunc(t.titre || t.projet, 24),
                  ),
                  datasets: [
                    {
                      label: "Estimé (h)",
                      data: filteredTaches.map((t) =>
                        statutFilter === "all" || statutFilter === "Estimé (h)"
                          ? t.estime
                          : null,
                      ),
                      backgroundColor: "#17790a",
                      borderColor: "#05458e",
                      borderRadius: 3,
                      barThickness: 10,
                    },

                    {
                      label: "Actuel — En cours",
                      data: filteredTaches.map((t) =>
                        statutFilter === "all" ||
                        statutFilter === "Actuel — En cours"
                          ? t.status !== "done"
                            ? t.actuel
                            : null
                          : null,
                      ),
                      backgroundColor: "#101e9a",
                      borderColor: "#fcd34d",
                      borderRadius: 3,
                      barThickness: 10,
                    },

                    {
                      label: "Actuel — En retard",
                      data: filteredTaches.map((t) =>
                        statutFilter === "all" ||
                        statutFilter === "Actuel — En retard"
                          ? t.status === "done" && t.actuel > t.estime
                            ? t.actuel
                            : null
                          : null,
                      ),
                      backgroundColor: "#d72c2c",
                      borderColor: "#fca5a5",
                      borderRadius: 3,
                      barThickness: 10,
                    },

                    {
                      label: "Actuel — Terminé",
                      data: filteredTaches.map((t) =>
                        statutFilter === "all" ||
                        statutFilter === "Actuel — Terminé"
                          ? t.status === "done" && t.actuel <= t.estime
                            ? t.actuel
                            : null
                          : null,
                      ),
                      backgroundColor: "#79cbec",
                      borderColor: "#86efac",
                      borderRadius: 3,
                      barThickness: 10,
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
                      labels: {
                        usePointStyle: true,
                        pointStyle: "rect",
                        boxWidth: 10,
                        padding: 20,
                        font: { size: 12 },
                      },
                    },
                    tooltip: {
                      callbacks: {
                        label: (ctx) => {
                          const t = taches[ctx.dataIndex];
                          if (ctx.dataset.label === "Estimé (h)")
                            return `  Estimé : ${t.estime} h`;
                          return [
                            `  Actuel : ${t.actuel} h`,
                            `  ${t.status === "done" ? "Terminé" : " En cours"}`,
                          ];
                        },
                      },
                    },
                  },
                  scales: {
                    x: {
                      grid: { color: "rgba(0,0,0,0.05)" },
                      ticks: {
                        font: { size: 11 },
                        maxRotation: 30,
                        callback: function (val, i) {
                          return taches[i]
                            ? trunc(taches[i].titre || taches[i].projet, 18)
                            : val;
                        },
                      },
                    },
                    y: {
                      beginAtZero: true,
                      grid: { color: "rgba(0,0,0,0.05)" },
                      ticks: { callback: (v) => `${v} h`, font: { size: 11 } },
                    },
                  },
                }}
              />
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
