import client from "./client";

export async function uploadDocument(file, onProgress) {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await client.post("/documents/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: onProgress
      ? (e) => onProgress(Math.round((e.loaded * 100) / e.total))
      : undefined,
  });
  return data;
}

export async function getDocuments() {
  const { data } = await client.get("/documents/");
  return data;
}

export async function getDocument(id) {
  const { data } = await client.get(`/documents/${id}`);
  return data;
}

export async function getDocumentStatus(id) {
  const { data } = await client.get(`/documents/${id}/status`);
  return data;
}

export async function deleteDocument(id) {
  await client.delete(`/documents/${id}`);
}
