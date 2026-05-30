import client from "./client";

export async function generateQuizOutline(documentId) {
  const { data } = await client.post("/quizzes/outline", {
    document_id: documentId,
  });
  return data;
}

export async function updateQuizOutline(quizId, sections) {
  const { data } = await client.put(`/quizzes/${quizId}/outline`, {
    sections,
  });
  return data;
}

export async function generateQuizQuestions(quizId) {
  const { data } = await client.post(`/quizzes/${quizId}/generate`);
  return data;
}

export async function getQuizzes() {
  const { data } = await client.get("/quizzes/");
  return data;
}

export async function getQuiz(quizId) {
  const { data } = await client.get(`/quizzes/${quizId}`);
  return data;
}

export async function getQuizDetail(quizId) {
  const { data } = await client.get(`/quizzes/${quizId}/detail`);
  return data;
}

export async function deleteQuiz(quizId) {
  await client.delete(`/quizzes/${quizId}`);
}

export async function submitQuiz(quizId, answers, timeTakenSeconds) {
  const { data } = await client.post(`/quizzes/${quizId}/submit`, {
    answers,
    time_taken_seconds: timeTakenSeconds,
  });
  return data;
}

export async function getAttempts(quizId) {
  const { data } = await client.get(`/quizzes/${quizId}/attempts`);
  return data;
}
