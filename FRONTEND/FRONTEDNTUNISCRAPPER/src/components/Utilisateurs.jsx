import { useState, useEffect } from "react";
import { Search, Plus, X } from "lucide-react";
import { getAllUsers, toggleActiveUser, addAdmin } from "../Services/ApiUser";
import { notify } from "../utils/notify";
import { useAuth } from "../AuthContext";

const BASE_URL = "http://localhost:5000";

//tranformation roles backedn en texte affichable UI
const roleLabels = {
  admin: "Administrateur",
  "chef de projet": "Chef de projet",
  employé: "Employé",
};

//classe tailwind selon role
const roleBadgeClass = {
  admin: "bg-purple-100 text-purple-600",
  "chef de projet": "bg-blue-100 text-blue-600",
  employé: "bg-indigo-100 text-indigo-600",
};

const avatarClass = {
  admin: "bg-purple-100 text-purple-600",
  "chef de projet": "bg-blue-100 text-blue-600",
  employé: "bg-indigo-100 text-indigo-600",
};

//normalise chemin avatar gerer url local externe et gere objet avatr
const resolveAvatarUrl = (avatar) => {
  if (!avatar) return null;

  if (typeof avatar === "string") {
    const normalizedAvatar = avatar.replace(/\\/g, "/").trim();

    if (!normalizedAvatar) return null;

    if (
      normalizedAvatar.startsWith("http://") ||
      normalizedAvatar.startsWith("https://")
    ) {
      return normalizedAvatar;
    }

    return normalizedAvatar.startsWith("/")
      ? `${BASE_URL}${normalizedAvatar}`
      : `${BASE_URL}/${normalizedAvatar}`;
  }

  if (typeof avatar === "object") {
    return (
      resolveAvatarUrl(avatar.avatar) ||
      resolveAvatarUrl(avatar.url) ||
      resolveAvatarUrl(avatar.path) ||
      resolveAvatarUrl(avatar.secure_url) ||
      resolveAvatarUrl(avatar.avatarUrl) ||
      resolveAvatarUrl(avatar.profileImage) ||
      resolveAvatarUrl(avatar.filename)
    );
  }

  return null;
};

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("tous");
  const { user: currentUser } = useAuth();

  // Modal ajouter admin
  const [showModal, setShowModal] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [formError, setFormError] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await getAllUsers();
      setUsers(res.data.users);
    } catch {
      notify.error("Erreur lors du chargement des utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  const filtered = users.filter((u) => {
    const matchSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = activeFilter === "tous" ? true : u.role === activeFilter;
    const currentUserId = currentUser?._id || currentUser?.id;
    const isNotMe = u._id !== currentUserId;
    return matchSearch && matchRole && isNotMe;
  });

  const handleToggleActive = async (id) => {
    try {
      const res = await toggleActiveUser(id);
      setUsers((prev) =>
        prev.map((u) => (u._id === id ? { ...u, isActive: !u.isActive } : u)),
      );
      notify.success(res.data.message);
    } catch {
      notify.error("Erreur lors de l'opération");
    }
  };

  const handleAddAdmin = async () => {
    setFormError("");
    if (!form.name || !form.email || !form.password) {
      return setFormError("Tous les champs sont obligatoires.");
    }
    setAddLoading(true);
    try {
      const res = await addAdmin(form);
      setUsers((prev) => [...prev, res.data.user]);
      notify.success("Admin créé avec succès !");
      setShowModal(false);
      setForm({ name: "", email: "", password: "" });
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Erreur lors de la création.",
      );
    } finally {
      setAddLoading(false);
    }
  };

  const totalAdmins = users.filter((u) => u.role === "admin").length;
  const totalEmployes = users.filter((u) => u.role === "employé").length;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Gestion des utilisateurs
          </h1>
          <p className="text-gray-500 mt-1">
            {totalAdmins} admin(s) · {totalEmployes} employé(s)
          </p>
        </div>

        {/* Bouton Ajouter Admin */}
        <button
          onClick={() => {
            setShowModal(true);
            setFormError("");
          }}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 transition"
        >
          <Plus className="w-4 h-4" />
          Ajouter un admin
        </button>
      </div>

      {/* Filtres */}
      <div className="flex gap-2 mb-5">
        {[
          { key: "tous", label: "Tous" },
          { key: "admin", label: "Admins" },
          { key: "employé", label: "Employés" },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setActiveFilter(f.key)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              activeFilter === f.key
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Recherche */}
      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Rechercher par nom ou email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl outline-none focus:border-indigo-400 bg-white text-sm"
        />
      </div>

      {/* Tableau */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">
                Nom
              </th>
              <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">
                Email
              </th>
              <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">
                Rôle
              </th>
              <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">
                Statut
              </th>
              <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-10 text-center text-gray-400 text-sm"
                >
                  Chargement...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-10 text-center text-gray-400 text-sm"
                >
                  Aucun utilisateur trouvé
                </td>
              </tr>
            ) : (
              filtered.map((user) => (
                <tr
                  key={user._id}
                  className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {resolveAvatarUrl(user.avatar) ? (
                        <>
                          <img
                            src={resolveAvatarUrl(user.avatar)}
                            alt={user.name}
                            className="w-8 h-8 rounded-full object-cover border border-gray-200"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                              const fallback =
                                e.currentTarget.nextElementSibling;
                              if (fallback) fallback.style.display = "flex";
                            }}
                          />
                          <div
                            className={`hidden w-8 h-8 rounded-full items-center justify-center text-sm font-bold ${avatarClass[user.role] || "bg-gray-100 text-gray-500"}`}
                          >
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                        </>
                      ) : (
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${avatarClass[user.role] || "bg-gray-100 text-gray-500"}`}
                        >
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span className="text-sm font-medium text-gray-800">
                        {user.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {user.email}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-medium ${roleBadgeClass[user.role] || "bg-gray-100 text-gray-500"}`}
                    >
                      {roleLabels[user.role] || user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-medium ${user.isActive ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-500"}`}
                    >
                      {user.isActive ? "Actif" : "Inactif"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleToggleActive(user._id)}
                      className={`text-sm font-medium transition px-3 py-1 rounded-lg ${
                        user.isActive
                          ? "text-red-500 hover:bg-red-50"
                          : "text-green-600 hover:bg-green-50"
                      }`}
                    >
                      {user.isActive ? "Désactiver" : "Activer"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Ajouter Admin */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            {/* Header modal */}
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-800">
                Ajouter un admin
              </h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  setForm({ name: "", email: "", password: "" });
                }}
                className="text-gray-400 hover:text-gray-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Erreur */}
            {formError && (
              <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                {formError}
              </div>
            )}

            {/* Champs */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Nom complet
                </label>
                <input
                  type="text"
                  placeholder="ex: hanine baccar"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  placeholder="ex: admin@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Mot de passe
                </label>
                <input
                  type="password"
                  placeholder="Min. 12 car., 1 majuscule, 1 chiffre, 1 spécial"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Doit contenir : 12 caractères min · 1 majuscule · 1 chiffre ·
                  1 spécial (@$!%*?&)
                </p>
              </div>
            </div>

            {/* Boutons */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowModal(false);
                  setForm({ name: "", email: "", password: "" });
                }}
                className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 transition"
              >
                Annuler
              </button>
              <button
                onClick={handleAddAdmin}
                disabled={addLoading}
                className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
              >
                {addLoading ? "Création..." : "Créer l'admin"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
