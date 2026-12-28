import { useState, useEffect, useMemo } from "react";
import DashboardLayout from "../components/ui/DashboardLayout";
import { Button } from "../components/ui/button";
import { AppelOffreDetail } from "./AppelOffredetails";
import {
  Search,
  CheckCircle,
  Trash2,
  Pencil,
  X,
  Loader2,
  ChevronDown,
  Filter,
  Plus,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import apiCategorie from "../Services/ApiCategorie";
import apiValidation from "../Services/ApiValidation";
import { notify } from "../utils/notify";
import { triggerKpiRefresh } from "../Services/UserKpi";

//transformation du date mongodb en format francais
const formatDate = (d) =>
  d ? format(new Date(d), "dd MMM yyyy", { locale: fr }) : "—";

//determine etat dun ao selon date expiration
const getStatut = (dateExpiration) => {
  if (!dateExpiration)
    return {
      label: "Inconnu",
      cls: "bg-gray-100 text-gray-500 border-gray-200",
    };
  const diff = Math.ceil((new Date(dateExpiration) - new Date()) / 86400000);
  if (diff < 0)
    return { label: "Expiré", cls: "bg-red-50 text-red-600 border-red-100" };
  if (diff <= 7)
    return {
      label: "Urgent",
      cls: "bg-orange-50 text-orange-600 border-orange-100",
    };
  return { label: "Actif", cls: "bg-green-50 text-green-700 border-green-100" };
};

// assoscie couleur selon confaince
const confianceCls = (c) => {
  if (c === "haute") return "bg-green-50 text-green-700 border-green-100";
  if (c === "moyenne") return "bg-yellow-50 text-yellow-700 border-yellow-100";
  if (c === "faible") return "bg-orange-50 text-orange-600 border-orange-100";
  return "bg-gray-100 text-gray-500 border-gray-200";
};

//ia gere fr et ar cette fonction recupere francais si existe sion arabe
const getTitrePrincipal = (titre) => {
  if (!titre) return "";
  if (typeof titre === "string") return titre;
  return titre.fr || titre.ar || "";
};

//retourne deusiéme langue
const getAutreTitre = (item) => {
  if (!item) return "";

  if (item.autre_titre) return item.autre_titre;

  if (item.titre && typeof item.titre === "object") {
    const principal = item.titre.fr || item.titre.ar || "";
    const secondaire =
      item.titre.fr && item.titre.ar
        ? item.langue === "ar"
          ? item.titre.fr
          : item.titre.ar
        : "";

    return secondaire && secondaire !== principal ? secondaire : "";
  }

  return "";
};

export default function Validation() {
  //tous ao classifié
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtres
  const [search, setSearch] = useState("");
  const [filterSecteur, setFilterSecteur] = useState("all");
  const [filterConfiance, setFilterConfiance] = useState("all");
  const [filterStatut, setFilterStatut] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  // Détail
  const [selectedOffre, setSelectedOffre] = useState(null);

  // Modal correction
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [secteurs, setSecteurs] = useState([]);
  const [sousSecteurs, setSousSecteurs] = useState({});
  const [titreCorrection, setTitreCorrection] = useState("");
  const [autreTitreCorrection, setAutreTitreCorrection] = useState("");

  //  lignes dynamiques multi-secteurs
  const [lignesSecteurs, setLignesSecteurs] = useState([
    { secteur: "", sous_secteur: "" },
  ]);

  useEffect(() => {
    charger();
    chargerSecteurs();
  }, []);

  const charger = async () => {
    setLoading(true);
    try {
      const data = await apiValidation.getAOsClassifies();
      //si backend renvoie autre chose alors tableau vide
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      notify.error("Erreur chargement : " + err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  //charger tout secteurs et sous secteurs
  const chargerSecteurs = async () => {
    try {
      const data = await apiCategorie.getSecteurs();
      const list = Array.isArray(data) ? data : [];
      setSecteurs(list.map((s) => s.nom));
      const map = {};
      list.forEach((s) => {
        map[s.nom] = s.sousSecteurs || [];
      });
      setSousSecteurs(map);
    } catch {
      /* silencieux */
    }
  };

  //validation classification ao
  const handleValider = async (item) => {
    try {
      await apiValidation.validerAO(item._id);
      triggerKpiRefresh();
      setItems((prev) =>
        prev.map((i) =>
          i._id === item._id ? { ...i, statut_validation: "validé" } : i,
        ),
      );
      notify.success(`Classification validée `);
    } catch (err) {
      notify.error(err.message, "error");
    }
  };

  //supprimer ao
  const handleSupprimer = async (item) => {
    try {
      await apiValidation.supprimerAO(item._id);
      triggerKpiRefresh();
      setItems((prev) => prev.filter((i) => i._id !== item._id));
      notify.success(`Appel d'offres supprimé`);
    } catch (err) {
      notify.error(err.message, "error");
    }
  };

  //  Ouvrir modal  initialiser avec secteurs existants correction secteur w itre
  const ouvrirCorrection = (item) => {
    setEditingItem(item);
    setTitreCorrection(getTitrePrincipal(item.titre));
    setAutreTitreCorrection(getAutreTitre(item));
    if (item.secteurs && item.secteurs.length > 0) {
      //affichage multi secteusr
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
          sous_secteur: item.sous_secteur || "",
        },
      ]);
    }
    setModalOpen(true);
  };

  //  Fonctions lignes dynamiques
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

  //  Sauvegarder avec tableau secteurs
  const sauvegarderCorrection = async () => {
    const valides = lignesSecteurs.filter((s) => s.secteur);
    if (valides.length === 0) {
      notify.error("Choisir au moins un secteur", "error");
      return;
    }
    if (!titreCorrection.trim()) {
      notify.error("Le titre est obligatoire", "error");
      return;
    }
    setSaving(true);
    try {
      await apiValidation.corrigerAO(
        editingItem._id,
        valides[0].secteur,
        valides[0].sous_secteur,
        valides,
        titreCorrection.trim(),
        autreTitreCorrection.trim(),
      );
      triggerKpiRefresh();
      setItems((prev) =>
        prev.map((i) =>
          i._id === editingItem._id
            ? {
                ...i,
                titre: titreCorrection.trim(),
                autre_titre: autreTitreCorrection.trim(),
                secteur: valides[0].secteur,
                sous_secteur: valides[0].sous_secteur,
                secteurs: valides,
                correction_manuelle: true,
              }
            : i,
        ),
      );
      notify.success(`Classification corrigée `);
      setModalOpen(false);
      setTitreCorrection("");
      setAutreTitreCorrection("");
      setEditingItem(null);
    } catch (err) {
      notify.error(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSupprimerFiltre = async () => {
    if (filtered.length === 0) return;
    try {
      const ids = filtered.map((i) => i._id);
      const result = await apiValidation.supprimerSelection(ids);
      triggerKpiRefresh();
      setItems((prev) => prev.filter((i) => !ids.includes(i._id)));
      notify.success(`${result.count} appels d'offres supprimés`);
    } catch (err) {
      notify.error(err.message, "error");
    }
  };

  const secteursUniques = useMemo(
    () =>
      [
        "all",
        ...new Set(items.map((i) => (i.secteur || "").trim()).filter(Boolean)),
      ].sort(),
    [items],
  );

  //recherche intelligenete
  const filtered = useMemo(() => {
    const q = search
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return items.filter((item) => {
      const text = (
        getTitrePrincipal(item.titre) +
        getAutreTitre(item) +
        (item.référence || "") +
        (item.secteur || "") +
        (item.sous_secteur || "")
      )
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      const statut = getStatut(
        item.dateExpération || item.dateExpiration,
      ).label;
      return (
        (!q || text.includes(q)) &&
        (filterSecteur === "all" ||
          (item.secteur || "").trim() === filterSecteur.trim()) &&
        (filterConfiance === "all" || item.confiance === filterConfiance) &&
        (filterStatut === "all" ||
          (filterStatut === "Validé"
            ? item.statut_validation === "validé"
            : statut === filterStatut))
      );
    });
  }, [items, search, filterSecteur, filterConfiance, filterStatut]);

  const hasFilters =
    search ||
    filterSecteur !== "all" ||
    filterConfiance !== "all" ||
    filterStatut !== "all";
  const activeFilters = [
    filterSecteur !== "all",
    filterConfiance !== "all",
    filterStatut !== "all",
  ].filter(Boolean).length;

  const resetFiltres = () => {
    setSearch("");
    setFilterSecteur("all");
    setFilterConfiance("all");
    setFilterStatut("all");
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Validation des classifications
          </h1>
          <p className="text-muted-foreground mt-1">
            Vérifiez, corrigez ou supprimez les appels d'offres classifiés
          </p>
        </div>
        {filtered.length > 0 && (
          <Button
            variant="destructive"
            onClick={() => setShowConfirmDelete(true)}
            className="gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Supprimer{" "}
            {hasFilters
              ? `les ${filtered.length} résultats`
              : `tout (${filtered.length})`}
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: "Total classifiés",
            value: items.length,
            color: "text-foreground",
          },
          {
            label: "Validés",
            value: items.filter((i) => i.statut_validation === "validé").length,
            color: "text-green-600",
          },
          {
            label: "Haute confiance",
            value: items.filter((i) => i.confiance === "haute").length,
            color: "text-blue-600",
          },
          {
            label: "Nulle",
            value: items.filter((i) => i.confiance !== "haute").length,
            color: "text-orange-500",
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
              placeholder="Rechercher par titre, référence, secteur..."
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
            {activeFilters > 0 && (
              <span className="bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                {activeFilters}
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
                {secteursUniques.map((s) => (
                  <option key={s} value={s}>
                    {s === "all" ? "Tous les secteurs" : s}
                  </option>
                ))}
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
                <option value="all">Toutes</option>
                <option value="haute">Haute</option>
                <option value="nulle">Nulle</option>
              </select>
            </div>
            <div className="flex-1 space-y-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Statut AO
              </label>
              <select
                value={filterStatut}
                onChange={(e) => setFilterStatut(e.target.value)}
                className="w-full border border-input rounded-md px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="all">Tous</option>
                <option value="Actif">Actif</option>
                <option value="Urgent">Urgent</option>
                <option value="Expiré">Expiré</option>
                <option value="Validé">Validé</option>
              </select>
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          {filtered.length} résultat{filtered.length !== 1 ? "s" : ""}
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
                    "Statut AO",
                    "Validation",
                    "Actions",
                  ].map((h, i) => (
                    <th
                      key={h}
                      className={`${i === 7 ? "text-right" : "text-left"} px-4 py-3 text-xs font-semibold text-muted-foreground uppercase whitespace-nowrap`}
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
                      colSpan={8}
                      className="px-6 py-16 text-center text-muted-foreground"
                    >
                      Aucun résultat
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => {
                    const statut = getStatut(
                      item.dateExpération || item.dateExpiration,
                    );
                    const estValide = item.statut_validation === "validé";
                    return (
                      <tr
                        key={item._id}
                        onClick={() => setSelectedOffre(item)}
                        className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3 text-xs font-mono text-muted-foreground whitespace-nowrap">
                          {item.référence || item._id?.slice(-8)}
                        </td>

                        <td
                          className="px-4 py-3 text-sm text-card-foreground"
                          style={{ maxWidth: 260 }}
                        >
                          <div className="space-y-1">
                            <span
                              title={getTitrePrincipal(item.titre)}
                              className="block font-medium"
                            >
                              {getTitrePrincipal(item.titre)?.length > 40
                                ? getTitrePrincipal(item.titre).slice(0, 40) +
                                  "..."
                                : getTitrePrincipal(item.titre) || "—"}
                            </span>
                            {getAutreTitre(item) && (
                              <span
                                title={getAutreTitre(item)}
                                className="block text-xs text-muted-foreground"
                              >
                                {getAutreTitre(item)?.length > 40
                                  ? getAutreTitre(item).slice(0, 40) + "..."
                                  : getAutreTitre(item)}
                              </span>
                            )}
                          </div>
                        </td>

                        {/*  Secteur(s) — badges multiples */}
                        <td className="px-4 py-3" style={{ maxWidth: 200 }}>
                          {item.secteurs && item.secteurs.length > 1 ? (
                            <div className="flex flex-wrap gap-1">
                              {item.secteurs.map((s, i) => (
                                <span
                                  key={i}
                                  className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium border
                                ${i === 0 ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border"}`}
                                >
                                  {(s.secteur || "").length > 18
                                    ? (s.secteur || "").slice(0, 18) + "…"
                                    : s.secteur || ""}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-medium border border-primary/20">
                              {item.secteur?.length > 25
                                ? item.secteur.slice(0, 25) + "…"
                                : item.secteur}
                            </span>
                          )}
                        </td>

                        {/*  Sous-secteur(s) — badges multiples */}
                        <td className="px-4 py-3" style={{ maxWidth: 200 }}>
                          {item.secteurs && item.secteurs.length > 1 ? (
                            <div className="flex flex-wrap gap-1">
                              {item.secteurs
                                .filter((s) => s.sous_secteur)
                                .map((s, i) => (
                                  <span
                                    key={i}
                                    className="inline-flex px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-xs border border-border"
                                  >
                                    {(s.sous_secteur || "").length > 20
                                      ? (s.sous_secteur || "").slice(0, 20) +
                                        "…"
                                      : s.sous_secteur}
                                  </span>
                                ))}
                            </div>
                          ) : item.sous_secteur ? (
                            <span className="inline-flex px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-xs border border-border">
                              {item.sous_secteur?.length > 28
                                ? item.sous_secteur.slice(0, 28) + "…"
                                : item.sous_secteur}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40 text-xs">
                              —
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          {item.confiance ? (
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${confianceCls(item.confiance)}`}
                            >
                              {item.confiance}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground/50">
                              —
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${statut.cls}`}
                          >
                            {statut.label}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${
                              estValide
                                ? "bg-green-50 text-green-700 border-green-100"
                                : "bg-yellow-50 text-yellow-600 border-yellow-100"
                            }`}
                          >
                            {estValide && <CheckCircle className="w-3 h-3" />}
                            {estValide ? "Validé" : "En attente"}
                          </span>
                        </td>

                        <td
                          className="px-4 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Valider"
                              disabled={estValide}
                              onClick={() => handleValider(item)}
                            >
                              <CheckCircle
                                className={`w-4 h-4 ${estValide ? "text-muted-foreground/30" : "text-green-600"}`}
                              />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Corriger"
                              onClick={() => ouvrirCorrection(item)}
                            >
                              <Pencil className="w-4 h-4 text-primary" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Supprimer"
                              onClick={() => handleSupprimer(item)}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
        {!loading && filtered.length > 0 && (
          <div className="px-6 py-3 bg-muted/30 border-t border-border text-center text-xs text-muted-foreground">
            {filtered.length} appel{filtered.length !== 1 ? "s" : ""} d'offres
            {items.length !== filtered.length
              ? ` (filtré sur ${items.length} total)`
              : " au total"}
          </div>
        )}
      </div>

      {selectedOffre && (
        <AppelOffreDetail
          offre={selectedOffre}
          onClose={() => setSelectedOffre(null)}
        />
      )}

      {/*  Modal correction — multi-secteurs */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Corriger la classification</DialogTitle>
          </DialogHeader>
          {editingItem && (
            <div className="space-y-4 py-2">
              {/* Info AO */}
              <div className="bg-muted/40 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">
                  Appel d'offres
                </p>
                <p className="text-sm font-medium">
                  {getTitrePrincipal(editingItem.titre) || "Sans titre"}
                </p>
                {getAutreTitre(editingItem) && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {getAutreTitre(editingItem)}
                  </p>
                )}
                {/* Badges secteurs actuels */}
                {editingItem.secteurs && editingItem.secteurs.length > 0 && (
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {editingItem.secteurs.map((s, i) => (
                      <span
                        key={i}
                        className={`text-xs px-2 py-0.5 rounded border
                        ${i === 0 ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border"}`}
                      >
                        {s.secteur}
                        {s.sous_secteur ? ` — ${s.sous_secteur}` : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="titre-correction">Titre</Label>
                <input
                  id="titre-correction"
                  type="text"
                  value={titreCorrection}
                  onChange={(e) => setTitreCorrection(e.target.value)}
                  placeholder="Modifier le titre"
                  className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="autre-titre-correction">Autre titre</Label>
                <input
                  id="autre-titre-correction"
                  type="text"
                  value={autreTitreCorrection}
                  onChange={(e) => setAutreTitreCorrection(e.target.value)}
                  placeholder="Ajouter un autre titre"
                  className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                />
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
                        className="mt-1.5 text-muted-foreground hover:text-destructive transition-colors"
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
      {showConfirmDelete && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold text-gray-800 mb-3">
              Confirmation de suppression
            </h2>

            <p className="text-gray-600 mb-6">
              Voulez-vous vraiment supprimer{" "}
              <span className="font-semibold">
                {hasFilters
                  ? `${filtered.length} appels d'offres filtrés`
                  : `${filtered.length} appels d'offres`}
              </span>{" "}
              ?
            </p>

            <div className="flex gap-3">
              {/* NON */}
              <button
                onClick={() => setShowConfirmDelete(false)}
                className="flex-1 border border-gray-200 py-2 rounded-xl hover:bg-gray-50"
              >
                Non
              </button>

              {/* OUI */}
              <button
                onClick={async () => {
                  await handleSupprimerFiltre();
                  setShowConfirmDelete(false);
                }}
                className="flex-1 bg-red-600 text-white py-2 rounded-xl hover:bg-red-700"
              >
                Oui, supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
