import apiClient from "./client";

// ---- Auth ----
export const registerUser = (data) => apiClient.post("/auth/register", data).then((r) => r.data);
export const loginUser = (data) => apiClient.post("/auth/login", data).then((r) => r.data);
export const getMe = () => apiClient.get("/auth/me").then((r) => r.data);

// ---- Datasets ----
export const uploadDataset = (file, onProgress) => {
  const form = new FormData();
  form.append("file", file);
  return apiClient
    .post("/datasets/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (e) => onProgress?.(Math.round((e.loaded * 100) / e.total)),
    })
    .then((r) => r.data);
};
export const listDatasets = () => apiClient.get("/datasets").then((r) => r.data);
export const getDataset = (id) => apiClient.get(`/datasets/${id}`).then((r) => r.data);
export const previewDataset = (id, rows = 20) =>
  apiClient.get(`/datasets/${id}/preview`, { params: { rows } }).then((r) => r.data);
export const renameDataset = (id, name) =>
  apiClient.put(`/datasets/${id}/rename`, { name }).then((r) => r.data);
export const deleteDataset = (id) => apiClient.delete(`/datasets/${id}`).then((r) => r.data);
export const downloadDataset = async (id, filename) => downloadBlob(`/datasets/${id}/download`, filename);
export const cleanDataset = (id, options) =>
  apiClient.post(`/datasets/${id}/clean`, options).then((r) => r.data);
export const profileDataset = (id) => apiClient.get(`/datasets/${id}/profile`).then((r) => r.data);
export const buildChart = (id, chartRequest) =>
  apiClient.post(`/datasets/${id}/chart`, chartRequest).then((r) => r.data);
export const autoVisualize = (id) =>
  apiClient.get(`/datasets/${id}/auto-visualize`).then((r) => r.data);

// ---- Analysis ----
export const getStatistics = (id) => apiClient.get(`/analysis/${id}/statistics`).then((r) => r.data);
export const getCorrelation = (id) => apiClient.get(`/analysis/${id}/correlation`).then((r) => r.data);
export const getInsights = (id) => apiClient.get(`/analysis/${id}/insights`).then((r) => r.data);

// ---- ML ----
export const trainModel = (payload) => apiClient.post("/ml/train", payload).then((r) => r.data);
export const listModels = () => apiClient.get("/ml/models").then((r) => r.data);
export const getModel = (id) => apiClient.get(`/ml/models/${id}`).then((r) => r.data);
export const predict = (payload) => apiClient.post("/ml/predict", payload).then((r) => r.data);
export const batchPredict = (modelId, file) => {
  const form = new FormData();
  form.append("file", file);
  return apiClient
    .post("/ml/batch-predict", form, {
      params: { model_id: modelId },
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((r) => r.data);
};
export const getFeatureImportance = (modelId) =>
  apiClient.get(`/ml/${modelId}/feature-importance`).then((r) => r.data);

// ---- Assistant ----
export const askAssistant = (datasetId, question) =>
  apiClient.post("/assistant/query", { dataset_id: datasetId, question }).then((r) => r.data);

// ---- AI AutoPilot (automation) ----
export const runAutoPilot = (datasetId, payload = {}) =>
  apiClient.post(`/automation/run/${datasetId}`, payload).then((r) => r.data);

// ---- Reports ----
export const generateReport = (datasetId, modelId) =>
  apiClient
    .post("/reports/generate", null, { params: { dataset_id: datasetId, model_id: modelId } })
    .then((r) => r.data);
export const listReports = () => apiClient.get("/reports").then((r) => r.data);
export const downloadReport = async (id, filename) => downloadBlob(`/reports/${id}/download`, filename || `report_${id}.pdf`);

// ---- Helper: authenticated file download (JWT is not sent by plain <a href>) ----
async function downloadBlob(path, filename) {
  const res = await apiClient.get(path, { responseType: "blob" });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename || "download");
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

// ---- Dashboard ----
export const getDashboardSummary = () => apiClient.get("/dashboard/summary").then((r) => r.data);
