import client from "./client";

export async function generateFlashcardOutline(body) {
  const { data } = await client.post("/flashcards/outline", body);
  return data;
}

export async function updateFlashcardOutline(setId, sections) {
  const { data } = await client.put(`/flashcards/${setId}/outline`, {
    sections,
  });
  return data;
}

export async function generateFlashcards(setId) {
  const { data } = await client.post(`/flashcards/${setId}/generate`);
  return data;
}

export async function getFlashcardSets() {
  const { data } = await client.get("/flashcards/");
  return data;
}

export async function getFlashcardSet(setId) {
  const { data } = await client.get(`/flashcards/${setId}`);
  return data;
}

export async function deleteFlashcardSet(setId) {
  await client.delete(`/flashcards/${setId}`);
}

export async function reviewCard(setId, cardId, confidence) {
  const { data } = await client.put(
    `/flashcards/${setId}/cards/${cardId}/review`,
    { confidence }
  );
  return data;
}
