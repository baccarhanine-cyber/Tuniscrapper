import axios from "axios";


//url backend
const BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api/kpi`
  : "http://localhost:5000/api/kpi";



 //creation insance axios avec baseURL et timeout 
const api = axios.create({ baseURL: BASE, timeout: 10000 });


//intercepteur JWT pour ajouter le token d'authentification à chaque requête
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  //si existe ajoute du header authorization
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export const getDisponibilite = () => api.get("/s1/disponibilite");

export const getExtractions = () => api.get("/s1/extractions");

export const getUtilisateurs = () => api.get("/s1/utilisateurs");

export const getDelaiExt = () => api.get("/s1/delai-extraction");

export const getPrecisionIA = () => api.get("/s2/precision-ia");

export const getCategories = () => api.get("/s2/categories");

export const getValidation = () => api.get("/s2/validation");

export const getDelaiValidation = () => api.get("/s2/delai-validation");

export const getTasks = () => api.get("/s3/tasks");

export const getPerformance = () => api.get("/s3/performance");

export const getProgressionTaches = () => api.get("/s3/progression");

export const getDelaiAO = () => api.get("/s3/delai-ao");


//avec utilisatuer id 
export const getTempsEleve = (userId) =>
  api.get(`/s3/temps-eleve?userId=${userId}`);

export const getStatutsAO = () => api.get("/s2/statuts-ao");

export const getExports = () => api.get("/s3/exports");