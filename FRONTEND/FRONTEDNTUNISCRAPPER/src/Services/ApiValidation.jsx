// Services/ApiValidation.js
import api from "./ApiClassification";

const BASE = "http://localhost:5000";

async function fetchApi(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
  return data;
}

// GET AOs classifiés depuis MongoDB directement
export async function getAOsClassifies() {
  return fetchApi(`${BASE}/classification/classes`);
}

// PUT valider
export async function validerAO(id) {
  return fetchApi(`${BASE}/classification/valider/${id}`, { method: "PUT" });
}

// PUT corriger
export async function corrigerAO(
  id,
  secteur,
  sous_secteur,
  secteurs = [],
  titre = "",
  autre_titre = "",
) {
  return api.corriger(
    id,
    secteur,
    sous_secteur,
    secteurs.length > 0 ? secteurs : [{ secteur, sous_secteur }],
    titre,
    autre_titre,
  );
}
// DELETE supprimer
export async function supprimerAO(id) {
  return fetchApi(`${BASE}/classification/supprimer/${id}`, {
    method: "DELETE",
  });
}

export async function supprimerSelection(ids) {
  return fetchApi(`${BASE}/classification/supprimer-selection`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
}

const apiValidation = {
  getAOsClassifies,
  validerAO,
  corrigerAO,
  supprimerAO,
  supprimerSelection,
};
export default apiValidation;
