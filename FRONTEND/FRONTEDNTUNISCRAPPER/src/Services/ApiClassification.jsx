const BASE = "http://localhost:5000";

// Helper fetch avec gestion d'erreurs
async function fetchApi(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Erreur ${res.status}`);
  }
  return data;
}

// Charger tous les AO depuis MongoDB
export async function getAppelsOffres() {
  return fetchApi(`${BASE}/appelsoffres?t=${Date.now()}`);
}

// Lancer la classification batch
export async function lancerClassification(limite = 200) {
  return fetchApi(`${BASE}/classification/batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ limite }),
  });
}

// Valider une classification (garder secteur actuel)
export async function validerClassification(id) {
  return fetchApi(`${BASE}/classification/classifier/${id}`, {
    method: "POST",
  });
}

// Corriger manuellement
export async function corrigerClassification(
  id,
  secteur,
  sous_secteur,
  secteurs = [],
  titre = "",
  autre_titre = "",
) {
  return fetchApi(`${BASE}/classification/corriger/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      titre,
      autre_titre,
      secteur,
      sous_secteur,
      secteurs: secteurs.length > 0 ? secteurs : [{ secteur, sous_secteur }],
    }),
  });
}

// Charger liste des secteurs (pour dropdown correction)
export async function getSecteurs() {
  return fetchApi(`${BASE}/classification/secteurs`);
}

// Charger uniquement les AO classifiés
export async function getAOsClasses() {
  return fetchApi(`${BASE}/classification/classes?t=${Date.now()}`);
}

const api = {
  getAOs: getAppelsOffres,
  lancerBatch: lancerClassification,
  valider: validerClassification,
  corriger: corrigerClassification,
  getSecteurs: getSecteurs,
  getAOsClasses: getAOsClasses,
};
export default api;
