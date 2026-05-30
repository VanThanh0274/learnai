import client from "./client";

export async function generateOutline(documentId) {
  const { data } = await client.post("/summaries/outline", {
    document_id: documentId,
  });
  return data;
}

export async function updateOutline(summaryId, sections) {
  const { data } = await client.put(`/summaries/${summaryId}/outline`, {
    sections,
  });
  return data;
}

export async function getSummaryByDocument(docId) {
  const { data } = await client.get(`/summaries/document/${docId}`);
  return data;
}

export function getGenerateURL(summaryId) {
  const base = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
  return `${base}/summaries/${summaryId}/generate`;
}

export async function exportSummaryPDF(summaryId) {
  const response = await client.get(`/summaries/${summaryId}/export-pdf`, {
    responseType: "blob",
  });
  return response.data;
}
