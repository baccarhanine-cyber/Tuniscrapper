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
import { Line, Bar } from "react-chartjs-2";
import { useRef, useState } from "react";
import DashboardLayout from "../components/ui/DashboardLayout";
import KpiCard from "../components/ui/KpiCard";
import { Button } from "../components/ui/button";
import {
  Activity,
  CheckCircle,
  Clock,
  Cpu,
  RefreshCw,
  AlertCircle,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import { useKpi } from "../Services/UserKpi";
import {
  getDisponibilite,
  getExtractions,
  getDelaiExt,
  getPrecisionIA,
} from "../Services/ApiKPI";
import {
  exportElementToPdf,
  exportSheetsToExcel,
} from "../utils/dashboardExport";

// Enregistre les modules Chart.js nécessaires à l'affichage
// des graphiques du tableau de bord administrateur.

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

// Composants visuels réutilisables pour les états du dashboard :
// chargement, erreur, vide et badge de statut temps réel.
const Skeleton = () => (
  <div className="h-28 animate-pulse rounded-xl border border-border bg-muted/40" />
);
const ChartSkel = () => (
  <div className="flex h-64 items-center justify-center rounded-xl border border-border bg-card">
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

const Card = ({ title, children }) => (
  <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
    <h2 className="mb-4 text-base font-semibold text-card-foreground">
      {title}
    </h2>
    {children}
  </div>
);

const BASE_OPTS = {
  responsive: true,
  plugins: { legend: { position: "top" } },
};

// Composant principal du tableau de bord admin.
export default function AdminDashboard() {
  // Intervalle de rafraîchissement automatique des KPI.
  const INTERVAL = 30_000;
  // Référence du conteneur principal, utilisée lors de l'export PDF.
  const dashRef = useRef(null);
  // États locaux pour suivre les exports en cours.
  const [pdfBusy, setPdfBusy] = useState(false);
  const [xlsBusy, setXlsBusy] = useState(false);

  // Étape 1 : récupération des KPI depuis l'API via le hook `useKpi`.
  const dispo = useKpi(getDisponibilite, INTERVAL);
  const ext = useKpi(getExtractions, INTERVAL);
  const delai = useKpi(getDelaiExt, INTERVAL);
  const precision = useKpi(getPrecisionIA, INTERVAL);

  // Sert à afficher l'état global de chargement dans le badge "Temps réel".
  const anyLoading = [dispo, ext, delai, precision].some((k) => k.loading);

  // données dérivées
  // Étape 2 : transformation des réponses API en données simples
  // que les cartes KPI et les graphiques peuvent exploiter.
  const dispoLabels = dispo.data?.mensuel?.map((m) => m.mois) ?? [];
  const dispoValues = dispo.data?.mensuel?.map((m) => m.taux) ?? [];

  // Calcul du nombre d'extractions réussies et échouées.
  const extReussies = ext.data?.reussies ?? 0;
  const extEchouees = (ext.data?.total ?? 0) - extReussies;

  // Préparation de la série mensuelle du délai moyen d'extraction.
  const delaiLabels = delai.data?.mensuel?.map((m) => m.mois) ?? [];
  const delaiValues = delai.data?.mensuel?.map((m) => m.delai) ?? [];

  // Calcul du nombre de classifications correctes et incorrectes.
  const iaCorrects = precision.data?.corrects ?? 0;
  const iaIncorrects = (precision.data?.total ?? 0) - iaCorrects;

  // Étape 3 : export du tableau de bord courant au format PDF.
  const handlePdf = async () => {
    try {
      setPdfBusy(true);
      await exportElementToPdf(dashRef.current, "dashboard-admin.pdf");
    } finally {
      setPdfBusy(false);
    }
  };

  // Étape 4 : export des KPI au format Excel sous forme de plusieurs feuilles.
  const handleExcel = () => {
    try {
      setXlsBusy(true);
      exportSheetsToExcel(
        [
          {
            name: "Resume",
            data: [
              {
                kpi: "Disponibilite Plateforme",
                valeur: dispo.data?.taux_disponibilite ?? 0,
              },
              {
                kpi: "Extractions Reussies",
                valeur: ext.data?.taux_extractions_reussies ?? 0,
              },
              {
                kpi: "Delai Moyen Extraction (s)",
                valeur: delai.data?.delai_moyen_s ?? 0,
              },
              {
                kpi: "Precision IA",
                valeur: precision.data?.precision_ia_pct ?? 0,
              },
            ],
          },
          {
            name: "Disponibilite",
            data: (dispo.data?.mensuel ?? []).map((m) => ({
              mois: m.mois,
              taux: m.taux,
            })),
          },
          {
            name: "Extractions",
            data: [
              { type: "Reussies", nombre: extReussies },
              { type: "Echouees", nombre: extEchouees },
            ],
          },
          {
            name: "Delais",
            data: (delai.data?.mensuel ?? []).map((m) => ({
              mois: m.mois,
              delai_moyen_s: m.delai,
            })),
          },
          {
            name: "PrecisionIA",
            data: [
              { type: "Correctes", nombre: iaCorrects },
              { type: "Incorrectes", nombre: iaIncorrects },
            ],
          },
        ],
        "dashboard-admin.xlsx",
      );
    } finally {
      setXlsBusy(false);
    }
  };

  // Étape 5 : rendu de l'interface complète du dashboard.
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
        {/* En-tête principal avec le titre et l'état global du système */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">
              Tableau de bord Admin
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Vue d'ensemble des activités et performances du système
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 rounded-full border px-3 py-1 text-sm text-muted-foreground">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
              Système actif
            </span>
            <LiveBadge loading={anyLoading} />
          </div>
        </div>

        {/* Cartes KPI : chaque bloc gère les cas chargement, erreur ou succès */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {dispo.loading ? (
            <Skeleton />
          ) : dispo.error ? (
            <ErrBadge msg={dispo.error} />
          ) : (
            <KpiCard
              title="Disponibilité Plateforme"
              icon={<Activity className="h-5 w-5" />}
              value={
                dispo.data?.taux_disponibilite != null
                  ? `${dispo.data.taux_disponibilite}%`
                  : "-"
              }
            />
          )}
          {ext.loading ? (
            <Skeleton />
          ) : ext.error ? (
            <ErrBadge msg={ext.error} />
          ) : (
            <KpiCard
              title="Extractions Réussies"
              icon={<CheckCircle className="h-5 w-5" />}
              value={
                ext.data?.taux_extractions_reussies != null
                  ? `${ext.data.taux_extractions_reussies}%`
                  : "-"
              }
              subtitle={`${extReussies} réussies sur ${ext.data?.total ?? 0}`}
            />
          )}
          {delai.loading ? (
            <Skeleton />
          ) : delai.error ? (
            <ErrBadge msg={delai.error} />
          ) : (
            <KpiCard
              title="Délai Moyen Extraction"
              icon={<Clock className="h-5 w-5" />}
              value={
                delai.data?.delai_moyen_s != null
                  ? `${delai.data.delai_moyen_s}s`
                  : "-"
              }
            />
          )}
          {precision.loading ? (
            <Skeleton />
          ) : precision.error ? (
            <ErrBadge msg={precision.error} />
          ) : (
            <KpiCard
              title="Précision IA"
              icon={<Cpu className="h-5 w-5" />}
              value={
                precision.data?.precision_ia_pct != null
                  ? `${precision.data.precision_ia_pct}%`
                  : "-"
              }
              subtitle={`${iaCorrects} corrects / ${precision.data?.total ?? 0} classés`}
            />
          )}
        </div>

        {/* Graphiques d'analyse des performances et de l'activité */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Taux de disponibilité mensuel">
            {dispo.loading ? (
              <ChartSkel />
            ) : dispo.error ? (
              <ErrBadge msg={dispo.error} />
            ) : dispoLabels.length === 0 ? (
              <Empty text="Aucune donnée disponible" />
            ) : (
              // Courbe mensuelle du taux de disponibilité.
              <Line
                data={{
                  labels: dispoLabels,
                  datasets: [
                    {
                      label: "Disponibilité (%)",
                      data: dispoValues,
                      borderColor: "#3aed70",
                      backgroundColor: "rgba(124,58,237,.1)",
                      fill: true,
                      tension: 0.4,
                      pointRadius: 4,
                      pointHoverRadius: 6,
                    },
                  ],
                }}
                options={{
                  ...BASE_OPTS,
                  scales: {
                    y: {
                      min: 0,
                      max: 100,
                      ticks: { callback: (v) => `${v}%` },
                    },
                  },
                }}
              />
            )}
          </Card>

          <Card title="Extractions réussies vs échouées">
            {ext.loading ? (
              <ChartSkel />
            ) : ext.error ? (
              <ErrBadge msg={ext.error} />
            ) : (
              // Histogramme des extractions réussies contre échouées.
              <Bar
                data={{
                  labels: ["Réussies", "Échouées"],
                  datasets: [
                    {
                      label: "Reussies",
                      data: [extReussies, null],
                      backgroundColor: ["#8bfa92"],
                      borderRadius: 6,
                    },
                    {
                      label: "Echouees",
                      data: [null, extEchouees],
                      backgroundColor: ["#c41414"],
                      borderRadius: 6,
                    },
                  ],
                }}
                options={BASE_OPTS}
              />
            )}
          </Card>

          <Card title="Délai moyen d'extraction par mois (s)">
            {delai.loading ? (
              <ChartSkel />
            ) : delai.error ? (
              <ErrBadge msg={delai.error} />
            ) : delaiLabels.length === 0 ? (
              <Empty text="Aucune extraction avec date début et fin" />
            ) : (
              // Histogramme du délai moyen d'extraction par mois.
              <Bar
                data={{
                  labels: delaiLabels,
                  datasets: [
                    {
                      label: "Délai moyen (s)",
                      data: delaiValues,
                      backgroundColor: "#4525a4",
                      borderRadius: 6,
                    },
                  ],
                }}
                options={{
                  ...BASE_OPTS,
                  scales: { y: { ticks: { callback: (v) => `${v}s` } } },
                }}
              />
            )}
          </Card>

          <Card title="Précision du modèle IA">
            {precision.loading ? (
              <ChartSkel />
            ) : precision.error ? (
              <ErrBadge msg={precision.error} />
            ) : precision.data?.total === 0 ? (
              <Empty text="Aucun appel d'offre classé par l'IA" />
            ) : (
              // Histogramme du niveau de précision de l'IA.
              <Bar
                data={{
                  labels: ["IA correcte", "IA incorrecte"],
                  datasets: [
                    {
                      label: "Correcte",
                      data: [iaCorrects, null],
                      backgroundColor: ["#059669"],
                      borderRadius: 6,
                    },
                    {
                      label: "Incorrect",
                      data: [null, iaIncorrects],
                      backgroundColor: ["#d21919"],
                      borderRadius: 6,
                    },
                  ],
                }}
                options={BASE_OPTS}
              />
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
