import axios from "axios";

const apiUrl = "http://localhost:5000/auth";

export async function register(userData) {
  return await axios.post(`${apiUrl}/register`, userData);
}

export async function login(credentials) {
  return await axios.post(`${apiUrl}/login`, credentials);
}

export async function logout() {
  return await axios.post(`${apiUrl}/logout`);
}

export async function activateAccount(token) {
  return await axios.get(`${apiUrl}/activate/${token}`);
}

export async function resendActivation(email) {
  return await axios.post(`${apiUrl}/resend-activation`, { email });
}
export const forgotPassword = async (email) => {
  return await axios.post(`${apiUrl}/forgot-password`, { email });
};
export const verifyResetCode = async (email, code) => {
  return await axios.post(`${apiUrl}/verify-reset-code`, { email, code });
};

export const resetPassword = async (email, code, password, confirmPassword) => {
  return await axios.patch(`${apiUrl}/reset-password`, {
    email,
    code,
    password,
    confirmPassword,
  });
};

//Profil connecté
export async function getMe() {
  const token = localStorage.getItem("token");
  return await axios.get(`${apiUrl}/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

// Récupérer tous les utilisateurs (admin uniquement)
export const getAllUsers = async () => {
  const token = localStorage.getItem("token");
  return await axios.get(`${apiUrl}/user`, {
    headers: { Authorization: `Bearer ${token}` },
  });
};

// activer désactiver un utilisateur
export const toggleActiveUser = async (id) => {
  const token = localStorage.getItem("token");
  return await axios.patch(
    `${apiUrl}/users/${id}/toggle-active`,
    {},
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
};

//modifier profil
export async function updateMe(data) {
  const token = localStorage.getItem("token");
  return await axios.patch(`${apiUrl}/Profil`, data, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export const addAdmin = async (data) => {
  const token = localStorage.getItem("token");
  return await axios.post(`${apiUrl}/admins`, data, {
    headers: { Authorization: `Bearer ${token}` },
  });
};

//ajout photo de profil
export async function uploadAvatar(formData) {
  const token = localStorage.getItem("token");
  return await axios.post(`${apiUrl}/upload-avatar`, formData, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "multipart/form-data",
    },
  });
}
