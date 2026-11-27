import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Axios Request Interceptor: Attach JWT Bearer Token if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export async function registerUser(username, email, password, role = "Standard") {
  try {
    const response = await api.post("/api/v1/auth/register", {
      username,
      email,
      password,
      role,
    });
    return response.data;
  } catch (error) {
    const detail = error.response?.data?.detail;
    throw new Error(detail || "Registration failed.");
  }
}

export async function loginUser(username, password) {
  try {
    const response = await api.post("/api/v1/auth/login", {
      username,
      password,
    });
    return response.data;
  } catch (error) {
    const detail = error.response?.data?.detail;
    throw new Error(detail || "Login failed. Please check credentials.");
  }
}

export async function fetchCurrentUser() {
  try {
    const response = await api.get("/api/v1/auth/me");
    return response.data;
  } catch (error) {
    const detail = error.response?.data?.detail;
    throw new Error(detail || "Failed to fetch user session.");
  }
}

export async function scanLabel(file) {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await api.post("/api/v1/scans/scan", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  } catch (error) {
    const detail = error.response?.data?.detail;
    throw new Error(detail || "Unable to reach the scan service.");
  }
}

export async function qaDeepScan(file) {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await api.post("/api/v1/scans/qa-deep-scan", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  } catch (error) {
    const detail = error.response?.data?.detail;
    throw new Error(detail || "Unable to reach the QA deep scan service.");
  }
}

export async function getAuditHistory() {
  try {
    const response = await api.get("/api/v1/scans/history");
    return response.data;
  } catch (error) {
    const detail = error.response?.data?.detail;
    throw new Error(detail || "Unable to fetch audit history.");
  }
}

export default api;
