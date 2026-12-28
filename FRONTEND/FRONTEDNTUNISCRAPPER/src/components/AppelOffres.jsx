import { useMemo, useState, useEffect } from "react";
import { format } from "date-fns"; //transforme date
import { fr } from "date-fns/locale"; //utilise mois en francais 
import { getAllOffres } from "../Services/ApiAppelOffre";
import { AppelOffreDetail } from "./AppelOffredetails";


//afficher une date propre dans l'interface
const formatDate = (dateString) =>
  dateString
    ? format(new Date(dateString), "dd MMM yyyy", { locale: fr })
    : "-";

    //calcule statut ao selon date expération
const getStatut = (dateExpiration) => {
  if (!dateExpiration) return { label: "Inconnu", color: "gray" };
  const today = new Date();
  const exp = new Date(dateExpiration);
  const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: "Expiré", color: "red" };
  if (diffDays <= 7) return { label: "Urgent", color: "orange" };
  return { label: "Actif", color: "green" };
};

const STATUT_COLORS = {
  green: "bg-green-50 text-green-700 border-green-100",
  orange: "bg-orange-50 text-orange-700 border-orange-100",
  red: "bg-red-50 text-red-600 border-red-100",
  gray: "bg-gray-50 text-gray-500 border-gray-100",
};

const SortIcon = ({ field, sortField, sortDir }) => {
  if (sortField !== field) return <span className="ml-1 text-gray-300">↕</span>;
  return <span className="ml-1">{sortDir === "asc" ? "↑" : "↓"}</span>;
};

export default function AppelOffres() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [paysFilter, setPaysFilter] = useState("all");
  const [natureFilter, setNatureFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [statutFilter, setStatutFilter] = useState("all");
  const [sortField, setSortField] = useState("dateDePublication");
  const [sortDir, setSortDir] = useState("desc");
  const [selectedOffre, setSelectedOffre] = useState(null);

  //1. charger les données appel api backedn et stocke data 
  useEffect(() => {
    getAllOffres()
      .then((res) => setData(res.data))
      .catch((err) => {
        console.error(err);
        setError("Erreur lors du chargement des appels d'offres");
      })
      .finally(() => setLoading(false));
  }, []);


  //filtrage avec useMemo evite recalcul inutile et plus peroformant
  const paysOptions = useMemo(
    () => ["all", ...new Set(data.map((d) => d.pays))],
    [data],
  );
  const natureOptions = useMemo(
    () => ["all", ...new Set(data.map((d) => d.nature))],
    [data],
  );

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const filteredData = useMemo(() => {
    let result = data.filter((item) => {
      const text = (
        (item.référence || "") +
        (item.titre || "") +
        (item.promoteur || "") +
        (item.pays || "") +
        (item.nature || "") +
        (item.Avis || "")
      )
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      const searchNorm = search
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      const matchSearch = text.includes(searchNorm);
      const matchPays = paysFilter === "all" ? true : item.pays === paysFilter;
      const matchNature =
        natureFilter === "all" ? true : item.nature === natureFilter;

      const matchDate = dateFilter
        ? item.dateDePublication &&
          new Date(item.dateDePublication).toISOString().slice(0, 10) ===
            dateFilter
        : true;
      const statut = getStatut(item.dateExpération);

      const matchStatut =
        statutFilter === "all" ? true : statut.label === statutFilter;

      return (
        matchSearch && matchPays && matchNature && matchDate && matchStatut
      );
    });

    result = [...result].sort((a, b) => {
      let valA, valB;
      if (sortField === "référence") {
        valA = (a.référence || "").toLowerCase();
        valB = (b.référence || "").toLowerCase();
        return sortDir === "asc"
          ? valA.localeCompare(valB)
          : valB.localeCompare(valA);
      }
      if (sortField === "dateDePublication") {
        valA = a.dateDePublication
          ? new Date(a.dateDePublication)
          : new Date(0);
        valB = b.dateDePublication
          ? new Date(b.dateDePublication)
          : new Date(0);
      } else if (sortField === "dateExpération") {
        valA = a.dateExpération ? new Date(a.dateExpération) : new Date(0);
        valB = b.dateExpération ? new Date(b.dateExpération) : new Date(0);
      }
      return sortDir === "asc" ? valA - valB : valB - valA;
    });

    return result;
  }, [
    data,
    search,
    paysFilter,
    natureFilter,
    dateFilter,
    sortField,
    sortDir,
    statutFilter,
  ]);

  if (loading)
    return (
      <div className="flex items-center justify-center h-40 text-gray-500">
        Chargement...
      </div>
    );

  if (error)
    return (
      <div className="flex items-center justify-center h-40 text-red-500">
        {error}
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Appels d'Offres
          </h1>
          <p className="text-sm text-gray-500">
            {filteredData.length} résultat(s) sur {data.length}
          </p>
        </div>
      </div>

      {/* Barre de filtres */}
      <div className="flex flex-wrap gap-3 items-center bg-white px-4 py-3 rounded-xl shadow-sm border border-gray-100">
        {/* Recherche */}
        <div className="relative flex-1 min-w-[220px]">
          <input
            type="text"
            placeholder="Rechercher par titre, référence, promoteur…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Filtrage statut */}
        <select
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
          value={statutFilter}
          onChange={(e) => setStatutFilter(e.target.value)}
        >
          <option value="all">Tous les statuts</option>
          <option value="Actif">Actif</option>
          <option value="Urgent">Urgent</option>
          <option value="Expiré">Expiré</option>
        </select>

        {/* Filtre Date unique */}
        <input
          type="date"
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          title="Filtrer par date de publication"
        />

        {/* Tri rapide */}
        <select
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
          value={`${sortField}__${sortDir}`}
          onChange={(e) => {
            const [f, d] = e.target.value.split("__");
            setSortField(f);
            setSortDir(d);
          }}
        >
          <option value="dateDePublication__desc">
            Publication (récent → ancien)
          </option>
          <option value="dateDePublication__asc">
            Publication (ancien → récent)
          </option>
          <option value="dateExpération__desc">
            Expiration (récent → ancien)
          </option>
          <option value="dateExpération__asc">
            Expiration (ancien → récent)
          </option>
          <option value="référence__asc">Référence (A → Z)</option>
          <option value="référence__desc">Référence (Z → A)</option>
        </select>

        {/* Reset */}
        {(dateFilter ||
          search ||
          paysFilter !== "all" ||
          natureFilter !== "all" ||
          statutFilter !== "all") && (
          <button
            onClick={() => {
              setSearch("");
              setPaysFilter("all");
              setNatureFilter("all");
              setDateFilter("");
              setStatutFilter("all");
            }}
            className="text-xs text-red-500 hover:text-red-700 border border-red-200 rounded-lg px-3 py-2 bg-white hover:bg-red-50 transition-colors"
          >
            Réinitialiser
          </button>
        )}
      </div>

      {/* Tableau */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs font-semibold text-gray-500">
                <th
                  className="px-4 py-3 cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => handleSort("référence")}
                >
                  Référence{" "}
                  <SortIcon
                    field="référence"
                    sortField={sortField}
                    sortDir={sortDir}
                  />
                </th>
                <th className="px-4 py-3">Titre</th>
                <th className="px-4 py-3">Promoteur</th>
                <th className="px-4 py-3">Avis</th>
                <th className="px-4 py-3">Nature</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Pays</th>
                <th
                  className="px-4 py-3 cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => handleSort("dateDePublication")}
                >
                  Publication{" "}
                  <SortIcon
                    field="dateDePublication"
                    sortField={sortField}
                    sortDir={sortDir}
                  />
                </th>
                <th
                  className="px-4 py-3 cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => handleSort("dateExpération")}
                >
                  Expiration{" "}
                  <SortIcon
                    field="dateExpération"
                    sortField={sortField}
                    sortDir={sortDir}
                  />
                </th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Financement</th>
                <th className="px-4 py-3">Cahier de charges</th>
                <th className="px-4 py-3">Secteur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredData.map((item) => {
                const statut = getStatut(item.dateExpération);
                return (
                  <tr
                    key={item._id}
                    //  AJOUT : ouvre le drawer au clic + curseur pointeur
                    onClick={() => setSelectedOffre(item)}
                    className="hover:bg-blue-50/60 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {item.référence}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="text-gray-900 truncate">{item.titre}</div>
                      <div className="text-xs text-gray-500">{item.source}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {item.promoteur}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 border border-green-100">
                        {item.Avis}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{item.nature}</td>
                    <td className="px-4 py-3 text-gray-700">{item.type}</td>
                    <td className="px-4 py-3 text-gray-700">{item.pays}</td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(item.dateDePublication)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(item.dateExpération)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border ${STATUT_COLORS[statut.color]}`}
                      >
                        {statut.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {item.TypeDeSourceDeFinancmenet}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {item.retraitDecahierDecharges}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{item.secteur}</td>
                  </tr>
                );
              })}

              {filteredData.length === 0 && (
                <tr>
                  <td
                    colSpan={13}
                    className="px-4 py-6 text-center text-sm text-gray-500"
                  >
                    Aucun appel d'offre ne correspond à ces critères.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/*  AJOUT : drawer de détail s'affiche quand une ligne est sélectionnée */}
      {selectedOffre && (
        <AppelOffreDetail
          offre={selectedOffre}
          onClose={() => setSelectedOffre(null)}
        />
      )}
    </div>
  );
}
