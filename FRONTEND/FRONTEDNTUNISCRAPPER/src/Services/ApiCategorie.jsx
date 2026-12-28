const BASE = "http://localhost:5000";

async function fetchApi(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
  return data;
}

// GET tous les secteurs
export async function getSecteurs() {
  return fetchApi(`${BASE}/secteurs`);
}

// POST créer un secteur
export async function creerSecteur(form) {
  return fetchApi(`${BASE}/secteurs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(form),
  });
}

// PUT modifier un secteur
export async function modifierSecteur(id, form) {
  return fetchApi(`${BASE}/secteurs/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(form),
  });
}

// DELETE supprimer un secteur
export async function supprimerSecteur(id) {
  return fetchApi(`${BASE}/${id}`, { method: "DELETE" });
}

const apiCategorie = {
  getSecteurs,
  creerSecteur,
  modifierSecteur,
  supprimerSecteur,
};

export default apiCategorie;
