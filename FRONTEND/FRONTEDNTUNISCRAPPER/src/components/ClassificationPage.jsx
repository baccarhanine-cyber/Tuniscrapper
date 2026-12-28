import { useState, useEffect } from "react";
import DashboardLayout from "../components/ui/DashboardLayout";
import { Button } from "../components/ui/button";
import {
  Brain,
  Play,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Pencil,
  Loader2,
  Search,
  Filter,
  ChevronDown,
  X,
  Plus,
  Trash2,
} from "lucide-react";
import { Progress } from "../components/ui/Progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import api from "../Services/ApiClassification";
import { notify } from "../utils/notify";
import { triggerKpiRefresh } from "../Services/UserKpi";

const ClassificationPage = () => {
  //liste de donner pour stockher AO
  const [items, setItems] = useState([]);
  //chargement donner
  const [loading, setLoading] = useState(true);
  //classification IA en cours
  const [running, setRunning] = useState(false);
  //barre de progression
  const [progress, setProgress] = useState(0);
  const [secteurs, setSecteurs] = useState([]);
  const [sousSecteurs, setSousSecteurs] = useState({});
  const [search, setSearch] = useState("");
  const [filterSecteur, setFilterSecteur] = useState("");
  const [filterStatut, setFilterStatut] = useState("");
  const [filterConfiance, setFilterConfiance] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [saving, setSaving] = useState(false);

  // Liste dynamique de secteurs dans la modal
  const [lignesSecteurs, setLignesSecteurs] = useState([
    { secteur: "", sous_secteur: "" },
  ]);

  useEffect(() => {
    chargerDonnees();
    chargerSecteurs();
  }, []);

  const chargerDonnees = async () => {
    setLoading(true);
    try {
      //2 appel parallele
      const [dataAll, dataClasses] = await Promise.all([
        api.getAOs(),
        api.getAOsClasses(),
      ]);
      const allList = Array.isArray(dataAll) ? dataAll : dataAll.data || [];
      const classesList = Array.isArray(dataClasses)
        ? dataClasses
        : dataClasses.data || [];
      //creer un dictionnaire pour accés rapide
      const classesMap = {};
      classesList.forEach((ao) => {
        classesMap[ao._id] = ao;
      });

      //construction des donnes fuison ao w class ia
      const liste = allList.map((ao) => {
        const classe = classesMap[ao._id];
        return {
          id: ao._id,
          reference:
            ao["référence"] ||
            ao.NumeroConsultation ||
            ao._id?.slice(-8) ||
            "N/A",
          title: ao.titre || ao.title || "Sans titre",
          secteur: classe?.secteur || ao.secteur || null,
          sousSecteur: classe?.sous_secteur || ao.sous_secteur || null,
          //  récupérer le tableau secteurs
          secteurs: classe?.secteurs || ao.secteurs || [],
          score: classe?.score_class
            ? Math.round(classe.score_class * 100)
            : null,
          confiance: classe?.confiance || null,
          langue: classe?.langue || ao.langue || "fr",
          correction: classe?.correction_manuelle || false,
          status: classe?.correction_manuelle
            ? "corrected"
            : classe?.secteur
              ? "validated"
              : "pending",
        };
      });
      setItems(liste);
    } catch (err) {
      notify.error("Erreur : " + err.message, { visualStyle: "glass" });
    } finally {
      setLoading(false);
    }
  };

  const chargerSecteurs = async () => {
    try {
      const data = await api.getSecteurs();
      setSecteurs(data.secteurs || []);
      setSousSecteurs(data.sous_secteurs || {});
    } catch {
      /* silencieux */
    }
  };

  //lancement classification
  const lancerClassification = async () => {
    //filtre uniquement les ao non classifiés
    const nonClasses = items.filter((i) => i.status === "pending");
    if (nonClasses.length === 0) {
      notify.error("Aucune donnée à classifier", { visualStyle: "glass" });
      return;
    }
    setRunning(true);
    setProgress(0);
    //progression fake intelligente
    const interval = setInterval(
      () => setProgress((p) => (p < 85 ? p + 5 : p)),
      1500,
    );
    try {
      const result = await api.lancerBatch(1000);
      clearInterval(interval);
      setProgress(100);
      triggerKpiRefresh();
      notify.success(
        `Classification terminée — ${result.count || 0} classifiés`,
        { visualStyle: "glass" },
      );
      setTimeout(() => {
        setRunning(false);
        setProgress(0);
        chargerDonnees();
      }, 800);
    } catch (err) {
      clearInterval(interval);
      setRunning(false);
      setProgress(0);
      notify.error("Erreur : " + err.message, { visualStyle: "glass" });
    }
  };

  //  Ouvrir modal  initialiser avec secteurs existants
  const ouvrirCorrection = (item) => {
    setSelectedItem(item);
    if (item.secteurs && item.secteurs.length > 0) {
      setLignesSecteurs(
        item.secteurs.map((s) => ({
          secteur: s.secteur || "",
          sous_secteur: s.sous_secteur || "",
        })),
      );
    } else {
      setLignesSecteurs([
        {
          secteur: item.secteur || "",
          sous_secteur: item.sousSecteur || "",
        },
      ]);
    }
    setModalOpen(true);
  };

  const ajouterLigne = () =>
    setLignesSecteurs((prev) => [...prev, { secteur: "", sous_secteur: "" }]);

  const supprimerLigne = (index) =>
    setLignesSecteurs((prev) => prev.filter((_, i) => i !== index));

  const modifierLigne = (index, field, value) =>
    setLignesSecteurs((prev) =>
      prev.map((s, i) =>
        i === index
          ? {
              ...s,
              [field]: value,
              ...(field === "secteur" ? { sous_secteur: "" } : {}),
            }
          : s,
      ),
    );

  const sauvegarderCorrection = async () => {
    //supprime lignes vides
    const valides = lignesSecteurs.filter((s) => s.secteur);
    if (valides.length === 0) {
      notify.error("Choisir au moins un secteur", { visualStyle: "glass" });
      return;
    }
    setSaving(true);
    try {
      //  Appel API existant  on passe secteur principal tableau secteurs
      await api.corriger(
        selectedItem.id,
        valides[0].secteur,
        valides[0].sous_secteur,
        valides,
      );
      triggerKpiRefresh(); //actualise automatiquement les kpi apres classification

      setItems((prev) =>
        prev.map((i) =>
          i.id === selectedItem.id
            ? {
                ...i,
                secteur: valides[0].secteur,
                sousSecteur: valides[0].sous_secteur,
                secteurs: valides,
                status: "corrected",
                correction: true,
              }
            : i,
        ),
      );
      notify.success(`Classification corrigée `, { visualStyle: "glass" });
      setModalOpen(false);
    } catch (err) {
      notify.error("Erreur : " + err.message, { visualStyle: "glass" });
    } finally {
      setSaving(false);
    }
  };

  const itemsFiltres = items.filter((item) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.reference.toLowerCase().includes(q) ||
      (item.secteur || "").toLowerCase().includes(q) ||
      (item.sousSecteur || "").toLowerCase().includes(q);
    const matchSecteur = !filterSecteur || item.secteur === filterSecteur;
    const matchStatut = !filterStatut || item.status === filterStatut;
    const matchConfiance =
      !filterConfiance || item.confiance === filterConfiance;
    return matchSearch && matchSecteur && matchStatut && matchConfiance;
  });

  const resetFiltres = () => {
    setSearch("");
    setFilterSecteur("");
    setFilterStatut("");
    setFilterConfiance("");
  };
  const hasFilters = search || filterSecteur || filterStatut || filterConfiance;
  const activeFilterCount = [
    filterSecteur,
    filterStatut,
    filterConfiance,
  ].filter(Boolean).length;

  const stats = {
    total: items.length,
    pending: items.filter((i) => i.status === "pending").length,
    validated: items.filter(
      (i) => i.status === "validated" || i.status === "corrected",
    ).length,
    corrected: items.filter((i) => i.status === "corrected").length,
  };

  const confidenceColor = (conf) => {
    if (conf === "haute") return "bg-success";
    if (conf === "nulle") return "bg-warning";
    return "bg-muted";
  };
  const confidencePct = (conf) => {
    if (conf === "haute") return 90;
    if (conf === "nulle") return 30;
    return 0;
  };

  const secteursUniques = [
    ...new Set(items.map((i) => i.secteur).filter(Boolean)),
  ].sort();

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Classification IA
          </h1>
          <p className="text-muted-foreground mt-1">
            Classification automatique des appels d'offres par secteur
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={chargerDonnees}
            disabled={loading || running}
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />{" "}
            Actualiser
          </Button>
          <Button
            onClick={lancerClassification}
            disabled={running || loading}
            className="gap-2"
          >
            {running ? (
              <Brain className="w-4 h-4 animate-pulse" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            {running
              ? "Classification en cours..."
              : "Lancer la classification"}
          </Button>
        </div>
      </div>

      {running && (
        <div className="mb-6 bg-card rounded-lg border border-border p-6">
          <p className="text-sm font-medium text-card-foreground mb-2">
            Analyse en cours...
          </p>
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-muted-foreground mt-2">
            {progress}% complété
          </p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total", value: stats.total, color: "text-foreground" },
          {
            label: "Non classifiés",
            value: stats.pending,
            color: "text-warning",
          },
          {
            label: "Classifiés",
            value: stats.validated,
            color: "text-success",
          },
          {
            label: "Corrigés manuellement",
            value: stats.corrected,
            color: "text-primary",
          },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="bg-card rounded-lg border border-border p-4 text-center"
          >
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      {/* Recherche + filtres */}
      <div className="mb-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            )}
          </div>
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className={`gap-2 ${showFilters ? "bg-muted" : ""}`}
          >
            <Filter className="w-4 h-4" /> Filtres
            {activeFilterCount > 0 && (
              <span className="bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showFilters ? "rotate-180" : ""}`}
            />
          </Button>
          {hasFilters && (
            <Button
              variant="ghost"
              onClick={resetFiltres}
              className="text-muted-foreground gap-1"
            >
              <X className="w-3.5 h-3.5" /> Réinitialiser
            </Button>
          )}
        </div>

        {showFilters && (
          <div className="flex gap-3 p-4 bg-muted/30 rounded-lg border border-border">
            <div className="flex-1 space-y-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Secteur
              </label>
              <select
                value={filterSecteur}
                onChange={(e) => setFilterSecteur(e.target.value)}
                className="w-full border border-input rounded-md px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Tous les secteurs</option>
                {secteursUniques.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 space-y-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Statut
              </label>
              <select
                value={filterStatut}
                onChange={(e) => setFilterStatut(e.target.value)}
                className="w-full border border-input rounded-md px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Tous</option>
                <option value="validated">Classifié</option>
                <option value="corrected">Corrigé</option>
                <option value="pending">En attente</option>
              </select>
            </div>
            <div className="flex-1 space-y-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Confiance
              </label>
              <select
                value={filterConfiance}
                onChange={(e) => setFilterConfiance(e.target.value)}
                className="w-full border border-input rounded-md px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Toutes</option>
                <option value="haute">Haute</option>
                <option value="nulle">Nulle</option>
              </select>
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          {itemsFiltres.length} résultat{itemsFiltres.length !== 1 ? "s" : ""}
          {hasFilters ? ` sur ${items.length} total` : ""}
        </p>
      </div>

      {/* Tableau */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20 gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" /> Chargement...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  {[
                    "Référence",
                    "Titre",
                    "Secteur(s)",
                    "Sous-secteur(s)",
                    "Confiance",
                    "Statut",
                    "Actions",
                  ].map((h, i) => (
                    <th
                      key={h}
                      className={`${i === 6 ? "text-right" : "text-left"} px-4 py-3 text-xs font-semibold text-muted-foreground uppercase whitespace-nowrap`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {itemsFiltres.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-16 text-center text-muted-foreground"
                    >
                      {hasFilters
                        ? "Aucun résultat"
                        : 'Cliquez sur "Lancer la classification"'}
                    </td>
                  </tr>
                ) : (
                  itemsFiltres.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-xs font-mono text-muted-foreground whitespace-nowrap">
                        {item.reference}
                      </td>
                      <td
                        className="px-4 py-3 text-sm font-medium text-card-foreground"
                        style={{ maxWidth: "200px" }}
                      >
                        <span title={item.title}>
                          {item.title.length > 40
                            ? item.title.slice(0, 40) + "..."
                            : item.title}
                        </span>
                      </td>

                      {/*  Secteur(s) */}
                      <td className="px-4 py-3" style={{ maxWidth: "200px" }}>
                        {item.secteurs && item.secteurs.length > 1 ? (
                          <div className="flex flex-wrap gap-1">
                            {item.secteurs.map((s, i) => (
                              <span
                                key={i}
                                className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium border
                              ${i === 0 ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border"}`}
                              >
                                {(s.secteur || "").length > 20
                                  ? (s.secteur || "").slice(0, 20) + "…"
                                  : s.secteur || ""}
                              </span>
                            ))}
                          </div>
                        ) : item.secteur ? (
                          <span className="inline-flex px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-medium border border-primary/20">
                            {item.secteur.length > 28
                              ? item.secteur.slice(0, 28) + "…"
                              : item.secteur}
                          </span>
                        ) : (
                          <span className="italic text-muted-foreground/50 text-xs">
                            Non classifié
                          </span>
                        )}
                      </td>

                      {/*  Sous-secteur(s) */}
                      <td className="px-4 py-3" style={{ maxWidth: "200px" }}>
                        {item.secteurs && item.secteurs.length > 1 ? (
                          <div className="flex flex-wrap gap-1">
                            {item.secteurs
                              .filter((s) => s.sous_secteur)
                              .map((s, i) => (
                                <span
                                  key={i}
                                  className="inline-flex px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-xs border border-border"
                                >
                                  {(s.sous_secteur || "").length > 22
                                    ? (s.sous_secteur || "").slice(0, 22) + "…"
                                    : s.sous_secteur}
                                </span>
                              ))}
                          </div>
                        ) : item.sousSecteur ? (
                          <span className="inline-flex px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-xs border border-border">
                            {item.sousSecteur.length > 30
                              ? item.sousSecteur.slice(0, 30) + "…"
                              : item.sousSecteur}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40 text-xs">
                            —
                          </span>
                        )}
                      </td>

                      {/* Confiance */}
                      <td className="px-4 py-3">
                        {item.confiance ? (
                          <div className="flex items-center gap-2">
                            <div className="w-12 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full ${confidenceColor(item.confiance)}`}
                                style={{
                                  width: `${confidencePct(item.confiance)}%`,
                                }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground capitalize">
                              {item.confiance}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground/50">
                            —
                          </span>
                        )}
                      </td>

                      {/* Statut */}
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1 whitespace-nowrap
                        ${item.status === "validated" ? "bg-success/10 text-success" : item.status === "corrected" ? "bg-primary/10 text-primary" : "bg-warning/10 text-warning"}`}
                        >
                          {item.status === "validated" && (
                            <CheckCircle className="w-3 h-3" />
                          )}
                          {item.status === "corrected" && (
                            <Pencil className="w-3 h-3" />
                          )}
                          {item.status === "pending" && (
                            <AlertCircle className="w-3 h-3" />
                          )}
                          {item.status === "validated"
                            ? "Classifié"
                            : item.status === "corrected"
                              ? "Corrigé"
                              : "En attente"}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        {item.secteur && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => ouvrirCorrection(item)}
                            className="text-primary hover:text-primary hover:bg-primary/10"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
        {itemsFiltres.length > 0 && (
          <div className="px-6 py-3 bg-muted/30 text-center text-xs text-muted-foreground border-t border-border">
            {itemsFiltres.length} appel{itemsFiltres.length !== 1 ? "s" : ""}{" "}
            d'offres
            {items.length !== itemsFiltres.length
              ? ` (filtré sur ${items.length} total)`
              : " au total"}
          </div>
        )}
      </div>

      {/*  Modal correction — lignes secteurs dynamiques */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Corriger la classification</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-4 py-2">
              {/* Info */}
              <div className="bg-muted/40 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">
                  Appel d'offres
                </p>
                <p className="text-sm font-medium">{selectedItem.title}</p>
              </div>

              {/* Lignes dynamiques */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Secteurs / Sous-secteurs</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={ajouterLigne}
                    className="gap-1 text-xs h-7"
                  >
                    <Plus className="w-3 h-3" /> Ajouter
                  </Button>
                </div>

                {lignesSecteurs.map((ligne, index) => (
                  <div
                    key={index}
                    className="flex gap-2 items-start p-3 bg-muted/30 rounded-lg border border-border"
                  >
                    <span className="text-xs text-muted-foreground font-mono mt-2 w-5">
                      {index + 1}.
                    </span>
                    <div className="flex-1 space-y-2">
                      <select
                        value={ligne.secteur}
                        onChange={(e) =>
                          modifierLigne(index, "secteur", e.target.value)
                        }
                        className="w-full border border-input rounded-md px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="">— Choisir un secteur —</option>
                        {secteurs.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      {ligne.secteur &&
                        sousSecteurs[ligne.secteur]?.length > 0 && (
                          <select
                            value={ligne.sous_secteur}
                            onChange={(e) =>
                              modifierLigne(
                                index,
                                "sous_secteur",
                                e.target.value,
                              )
                            }
                            className="w-full border border-input rounded-md px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                          >
                            <option value="">
                              — Choisir un sous-secteur —
                            </option>
                            {sousSecteurs[ligne.secteur].map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        )}
                    </div>
                    {lignesSecteurs.length > 1 && (
                      <button
                        onClick={() => supprimerLigne(index)}
                        className="mt-1.5 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
                {lignesSecteurs.length > 1 && (
                  <p className="text-xs text-muted-foreground">
                    Le premier secteur sera le principal.
                  </p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={sauvegarderCorrection}
              disabled={saving || !lignesSecteurs[0]?.secteur}
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sauvegarde...
                </>
              ) : (
                "Sauvegarder"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default ClassificationPage;
