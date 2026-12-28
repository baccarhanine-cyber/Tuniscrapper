import axios from "axios";

const apiUrl = "http://localhost:5000/extractions";

//lancer extraction
export async function lancerExtraction(sourceWebId) {
  return await axios.post(`${apiUrl}/lancer`, { sourceWebId });
}

//Arrêter une extraction
export async function arreterExtraction(sourceWebId) {
  return await axios.post(`${apiUrl}/arreter/${sourceWebId}`);
}

export async function getHistorique() {
  return await axios.get(`${apiUrl}/history`);
}
