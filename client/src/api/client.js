import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.message ||
      'An unexpected network error occurred.';
    return Promise.reject(new Error(message));
  }
);

export async function getHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function getStudioOptions() {
  const { data } = await api.get('/conversions/options');
  return data;
}

export async function runOcr(file) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/conversions/ocr', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function extractDocumentText(file) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/conversions/extract-text', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function generateHandwritingPdf(payload) {
  const { data } = await api.post('/conversions/handwriting', payload);
  return data;
}

export async function exportDocx(payload) {
  const response = await api.post('/conversions/export-docx', payload, {
    responseType: 'blob',
  });
  return response.data;
}

export async function getConversions(params = {}) {
  const { data } = await api.get('/conversions', { params });
  return data;
}

export async function createConversion(payload) {
  const { data } = await api.post('/conversions', payload);
  return data;
}

export async function updateConversion(id, payload) {
  const { data } = await api.patch(`/conversions/${id}`, payload);
  return data;
}

export async function deleteConversion(id) {
  const { data } = await api.delete(`/conversions/${id}`);
  return data;
}

export async function clearConversions() {
  const { data } = await api.delete('/conversions');
  return data;
}

export function getDownloadUrl(pdfFilename, inline = false) {
  if (!pdfFilename) return '#';
  const query = inline ? '?inline=true' : '';
  return `${API_BASE_URL}/downloads/${encodeURIComponent(pdfFilename)}${query}`;
}

export default api;
