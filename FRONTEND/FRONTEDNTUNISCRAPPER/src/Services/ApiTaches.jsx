import axios from "axios";

const BASE = "http://localhost:5000";

// Token depuis localStorage
const authHeader = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

// Appels d'offre
export async function getAllAppels() {
  return await axios.get(`${BASE}/appelsoffres`, authHeader());
}

//  Utilisateurs (employés)
export async function getAllEmployes() {
  return await axios.get(`${BASE}/auth/user`, authHeader());
}

//  Tâches
export async function getAllTasks() {
  return await axios.get(`${BASE}/tasks`, authHeader());
}

export async function createTask(data) {
  return await axios.post(`${BASE}/tasks`, data, authHeader());
}

export async function createBulkTasks(data) {
  return await axios.post(`${BASE}/tasks/bulk`, data, authHeader());
}

export async function updateTask(id, data) {
  return await axios.put(`${BASE}/tasks/${id}`, data, authHeader());
}

export async function deleteTask(id) {
  return await axios.delete(`${BASE}/tasks/${id}`, authHeader());
}

// Pour l'employé : toggle statut uniquement
export async function toggleTaskStatus(id, currentStatus) {
  return await axios.put(
    `${BASE}/tasks/${id}`,
    { status: currentStatus === "done" ? "todo" : "done" },
    authHeader(),
  );
}

export async function getAvailableAppels(assigneeId) {
  return await axios.get(
    `${BASE}/tasks/available-appels?assignee=${assigneeId}`,
    authHeader(),
  );
}
