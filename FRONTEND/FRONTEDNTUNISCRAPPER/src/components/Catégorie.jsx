import DashboardLayout from "../components/ui/DashboardLayout";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { notify } from "../utils/notify";

import {
  Plus,
  Pencil,
  Trash2,
  Search,
  ChevronDown,
  ChevronRight,
  X,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import apiCategorie from "../Services/ApiCategorie";
import { useState, useEffect, Fragment } from "react";

const Categories = () => {
  const [secteurs, setSecteurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState({});
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  // Modal
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    nom: "",
    description: "",
    sousSecteurs: [],
  });
  const [newSous, setNewSous] = useState("");
  const [saving, setSaving] = useState(false);

  //chargement API
  useEffect(() => {
    charger();
  }, []);

  const charger = async () => {
    setLoading(true);
    try {
      const data = await apiCategorie.getSecteurs();
      setSecteurs(Array.isArray(data) ? data : []);
    } catch (err) {
      notify.error("Erreur chargement : " + err.message);
    } finally {
      setLoading(false);
    }
  };

  //reset form and ouvre modal
  const openCreate = () => {
    setEditingId(null);
    setForm({ nom: "", description: "", sousSecteurs: [] });
    setNewSous("");
    setDialogOpen(true);
  };

  const openEdit = (s) => {
    setEditingId(s._id);
    setForm({
      nom: s.nom,
      description: s.description || "",
      sousSecteurs: [...(s.sousSecteurs || [])],
    });
    setNewSous("");
    setDialogOpen(true);
  };

  const ajouterSous = () => {
    const val = newSous.trim();
    if (!val || form.sousSecteurs.includes(val)) return;
    setForm((f) => ({ ...f, sousSecteurs: [...f.sousSecteurs, val] }));
    setNewSous("");
  };

  //gestoin du sou secteurs
  const retirerSous = (s) =>
    setForm((f) => ({
      ...f,
      sousSecteurs: f.sousSecteurs.filter((x) => x !== s),
    }));

  const handleSave = async () => {
    if (!form.nom.trim()) {
      notify.error("Le nom est requis");
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await apiCategorie.modifierSecteur(editingId, form);
        notify.success(`Secteur "${form.nom}" modifié `);
      } else {
        await apiCategorie.creerSecteur(form);
        notify.success(`Secteur "${form.nom}" créé `);
      }
      setDialogOpen(false);
      charger();
    } catch (err) {
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, nom) => {
    try {
      await apiCategorie.supprimerSecteur(id);
      notify.success(`Secteur "${nom}" supprimé`);
      charger();
    } catch (err) {
      notify.error(err.message);
    }
  };

  //sert a ouvrir ou fermer affichage sous secteurs
  const toggleExpand = (id) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  //filtrage bel nom description w sous secteurs
  const filtered = secteurs.filter(
    (s) =>
      s.nom.toLowerCase().includes(search.toLowerCase()) ||
      (s.description || "").toLowerCase().includes(search.toLowerCase()) ||
      (s.sousSecteurs || []).some((ss) =>
        ss.toLowerCase().includes(search.toLowerCase()),
      ),
  );

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Catégories de classification
          </h1>
          <p className="text-muted-foreground mt-1">
            {secteurs.length} secteur{secteurs.length !== 1 ? "s" : ""} défini
            {secteurs.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Nouveau secteur
        </Button>
      </div>

      {/* Recherche */}
      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher secteur ou sous-secteur..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2"
          >
            <X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
          </button>
        )}
      </div>

      {/* Tableau */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {["Secteur", "Description", "Sous-secteurs", "Actions"].map(
                (h, i) => (
                  <th
                    key={h}
                    className={`${i === 3 ? "text-right" : "text-left"} px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider`}
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-6 py-16 text-center text-muted-foreground"
                >
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Chargement...
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-6 py-12 text-center text-muted-foreground"
                >
                  Aucun secteur trouvé
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <Fragment key={s._id}>
                  <tr className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <button
                        onClick={() =>
                          s.sousSecteurs?.length > 0 && toggleExpand(s._id)
                        }
                        className="flex items-center gap-2 font-medium text-sm text-card-foreground hover:text-primary"
                      >
                        {s.sousSecteurs?.length > 0 ? (
                          expanded[s._id] ? (
                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                          )
                        ) : (
                          <span className="w-4 inline-block" />
                        )}
                        {s.nom}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {s.description || (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                        {s.sousSecteurs?.length || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(s)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setShowConfirmDelete(true)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </td>
                  </tr>

                  {expanded[s._id] &&
                    s.sousSecteurs?.map((ss) => (
                      <tr
                        key={`${s._id}-${ss}`}
                        className="bg-muted/20 border-b border-border/50 last:border-0"
                      >
                        <td
                          colSpan={4}
                          className="px-6 py-2 pl-16 text-sm text-muted-foreground"
                        >
                          <span className="inline-flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary/50 shrink-0" />
                            {ss}
                          </span>
                        </td>
                      </tr>
                    ))}
                </Fragment>
              ))
            )}
          </tbody>
        </table>

        {!loading && filtered.length > 0 && (
          <div className="px-6 py-3 bg-muted/30 border-t border-border text-center text-xs text-muted-foreground">
            {filtered.length} secteur{filtered.length !== 1 ? "s" : ""}
            {secteurs.length !== filtered.length
              ? ` (filtré sur ${secteurs.length} total)`
              : " au total"}
          </div>
        )}
      </div>

      {/* Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Modifier le secteur" : "Nouveau secteur"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Nom du secteur</Label>
              <Input
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                placeholder="ex: Informatique & Télécoms"
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Description optionnelle"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label>Sous-secteurs</Label>
              <div className="flex gap-2">
                <Input
                  value={newSous}
                  onChange={(e) => setNewSous(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && (e.preventDefault(), ajouterSous())
                  }
                  placeholder="Ajouter un sous-secteur... (Entrée)"
                  className="flex-1"
                />
                <Button type="button" variant="outline" onClick={ajouterSous}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              {form.sousSecteurs.length > 0 && (
                <div className="flex flex-wrap gap-2 p-3 bg-muted/30 rounded-lg border border-border min-h-[48px]">
                  {form.sousSecteurs.map((ss) => (
                    <span
                      key={ss}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary text-xs rounded-full border border-primary/20"
                    >
                      {ss}
                      <button
                        onClick={() => retirerSous(ss)}
                        className="hover:text-destructive ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleSave} disabled={saving || !form.nom.trim()}>
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sauvegarde...
                </>
              ) : editingId ? (
                "Modifier"
              ) : (
                "Créer"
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
              <span className="font-semibold"></span> ?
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
                  await handleDelete();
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
};

export default Categories;
