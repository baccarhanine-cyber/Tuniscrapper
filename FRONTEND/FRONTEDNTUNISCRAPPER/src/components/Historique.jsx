import { useEffect, useState } from "react";
import DashboardLayout from "../components/ui/DashboardLayout";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/Badge";
import {
  History,
  CheckCircle2,
  XCircle,
  Clock,
  Database,
  TrendingUp,
  AlertCircle,
  StopCircle,
  PauseCircle,
} from "lucide-react";
import { getHistorique } from "../Services/ApiExtraction";

const Historique = () => {
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistorique() {
      try {
        const res = await getHistorique();
        setHistoryData(res.data.extractions);
      } catch (error) {
        console.error("Erreur historique :", error);
      } finally {
        setLoading(false);
      }
    }
    fetchHistorique();
  }, []);

  // fonction qui détermine le vrai statut à afficher
  const getStatutReel = (item) => {
    const statut = item.statut || "";

    // Cas 1 : statut explicitement ARRETEE
    if (statut === "ARRETEE") return "ARRETEE";

    // Cas 2 : statut TERMINEE mais arrêtée manuellement
    // (backend met TERMINEE même si arrêtée on détecte via arretee: true)
    if (item.arretee === true) return "ARRETEE";

    // Cas 3 : statut TERMINEE mais un logErreur d'arrêt est présent
    if (
      statut === "TERMINEE" &&
      item.logErreur &&
      (item.logErreur.toLowerCase().includes("arrêt") ||
        item.logErreur.toLowerCase().includes("arret") ||
        item.logErreur.toLowerCase().includes("stop") ||
        item.logErreur.toLowerCase().includes("interrompu") ||
        item.logErreur.toLowerCase().includes("manuellement"))
    ) {
      return "ARRETEE";
    }

    return statut || "ERREUR";
  };

  const statusConfig = {
    TERMINEE: {
      icon: <CheckCircle2 className="h-4 w-4 text-green-500" />,
      badge: "bg-green-100 text-green-700 border-green-200",
      label: "Réussie",
    },
    ERREUR: {
      icon: <XCircle className="h-4 w-4 text-red-500" />,
      badge: "bg-red-100 text-red-700 border-red-200",
      label: "Erreur",
    },
    EN_COURS: {
      icon: <Clock className="h-4 w-4 text-blue-500 animate-spin" />,
      badge: "bg-blue-100 text-blue-700 border-blue-200",
      label: "En cours",
    },
    ARRETEE: {
      icon: <StopCircle className="h-4 w-4 text-orange-500" />,
      badge: "bg-orange-100 text-orange-700 border-orange-200",
      label: "Arrêtée",
    },
  };

  // Résout le nom affiché depuis la sourceWeb
  const getSourceName = (sourceWebId) => {
    if (!sourceWebId) return "Source inconnue";
    const url = sourceWebId.UrlBase || "";
    if (url.includes("tuneps")) return "TUNEPS";
    if (url.includes("marchespublics")) return "Marchés Publics";
    // fallback : nom du site si disponible, sinon domaine extrait
    if (sourceWebId.nomSite) return sourceWebId.nomSite;
    try {
      return new URL(url).hostname.replace("www.", "").toUpperCase();
    } catch {
      return "Source inconnue";
    }
  };

  if (loading)
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64 text-muted-foreground gap-2">
          <Clock className="w-5 h-5 animate-spin" /> Chargement...
        </div>
      </DashboardLayout>
    );

  // Stats rapides en haut
  const total = historyData.length;
  const terminees = historyData.filter(
    (h) => getStatutReel(h) === "TERMINEE",
  ).length;
  //  NOUVEAU : compter les arrêtées dans les stats
  const arretees = historyData.filter(
    (h) => getStatutReel(h) === "ARRETEE",
  ).length;

  const erreur = historyData.filter(
    (h) => getStatutReel(h) === "ERREUR",
  ).length;

  const totalArticles = historyData.reduce(
    (acc, h) => acc + (h.nbArticlesExtraits || 0),
    0,
  );

  return (
    <DashboardLayout>
      <div className="max-w-4xl">
        {/* En-tête */}
        <div className="flex items-center gap-3 mb-6">
          <History className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-2xl font-bold">Historique</h2>
            <p className="text-muted-foreground text-sm">
              Suivi de toutes les extractions
            </p>
          </div>
        </div>

        {/* Résumé —  MODIFIÉ : ajout colonne Arrêtées */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            {
              label: "Extractions",
              value: total,
              icon: <History className="w-4 h-4" />,
            },
            {
              label: "Réussies",
              value: terminees,
              icon: <CheckCircle2 className="w-4 h-4 text-green-500" />,
            },
            {
              label: "Arrêtées",
              value: arretees,
              icon: <PauseCircle className="w-4 h-4 text-orange-500" />,
            },
          ].map((s, i) => (
            <div
              key={i}
              className="bg-muted/40 border border-border rounded-xl p-4 flex items-center gap-3"
            >
              <div className="text-muted-foreground">{s.icon}</div>
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-xl font-bold text-foreground">{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Liste */}
        <div className="space-y-2">
          {historyData.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">
              Aucune extraction trouvée
            </p>
          ) : (
            historyData.map((item) => {
              const debut = new Date(item.datedebut);
              const fin = item.datefin ? new Date(item.datefin) : null;
              const duration = fin
                ? Math.round((fin - debut) / 1000) + " sec"
                : "En cours";

              //  MODIFIÉ : utiliser getStatutReel au lieu de item.statut directement
              const statutReel = getStatutReel(item);
              const cfg = statusConfig[statutReel] || statusConfig.ERREUR;
              const sourceName = getSourceName(item.sourceWebId);
              const extraits = item.nbArticlesExtraits ?? 0;
              const nouveaux = item.nbNouveaux ?? null;

              return (
                <Card
                  key={item._id}
                  className="hover:bg-muted/20 transition-colors"
                >
                  <CardContent className="flex items-center justify-between py-4 px-5">
                    <div className="flex items-center gap-4">
                      {cfg.icon}
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm text-foreground">
                            {sourceName}
                          </p>
                          {nouveaux !== null && nouveaux > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5">
                              <TrendingUp className="w-3 h-3" />+{nouveaux}{" "}
                              nouveaux
                            </span>
                          )}
                        </div>
                        {/* Métadonnées */}
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                          <Clock className="h-3 w-3" />
                          {debut.toLocaleString("fr-FR")}
                          <span className="text-border">·</span>
                          {duration}
                          <span className="text-border">·</span>
                        </p>
                        {/* Erreur éventuelle */}
                        {item.logErreur && (
                          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> {item.logErreur}
                          </p>
                        )}
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className={`text-xs font-semibold ${cfg.badge}`}
                    >
                      {cfg.label}
                    </Badge>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Historique;
