import client from "./client";

export async function createConversation(documentIds = [], title = null) {
  const { data } = await client.post("/chat/conversations", {
    document_ids: documentIds,
    title,
  });
  return data;
}

export async function getConversations() {
  const { data } = await client.get("/chat/conversations");
  return data;
}

export async function getConversation(convId) {
  const { data } = await client.get(`/chat/conversations/${convId}`);
  return data;
}

export async function deleteConversation(convId) {
  await client.delete(`/chat/conversations/${convId}`);
}

export async function renameConversation(convId, title) {
  const { data } = await client.put(`/chat/conversations/${convId}`, { title });
  return data;
}

export function getSendMessageURL(convId) {
  const base = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
  return `${base}/chat/conversations/${convId}/message`;
}
