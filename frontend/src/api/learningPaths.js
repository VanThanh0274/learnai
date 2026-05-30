import client from "./client";

export async function generatePathOutline(body) {
  const { data } = await client.post("/learning-paths/outline", body);
  return data;
}

export async function updatePathOutline(pathId, phases) {
  const { data } = await client.put(`/learning-paths/${pathId}/outline`, {
    phases,
  });
  return data;
}

export async function generatePath(pathId) {
  const { data } = await client.post(`/learning-paths/${pathId}/generate`);
  return data;
}

export async function getLearningPaths() {
  const { data } = await client.get("/learning-paths/");
  return data;
}

export async function getLearningPath(pathId) {
  const { data } = await client.get(`/learning-paths/${pathId}`);
  return data;
}

export async function deleteLearningPath(pathId) {
  await client.delete(`/learning-paths/${pathId}`);
}

export async function generateLesson(pathId, lessonId) {
  const { data } = await client.post(
    `/learning-paths/${pathId}/lessons/${lessonId}/generate`
  );
  return data;
}

export function generateLessonSSEUrl(pathId, lessonId) {
  return `${client.defaults.baseURL}/learning-paths/${pathId}/lessons/${lessonId}/generate`;
}

export async function getLessonContent(pathId, lessonId) {
  const { data } = await client.get(
    `/learning-paths/${pathId}/lessons/${lessonId}`
  );
  return data;
}

export async function completeLesson(pathId, lessonId, body) {
  const { data } = await client.post(
    `/learning-paths/${pathId}/lessons/${lessonId}/complete`,
    body
  );
  return data;
}

export async function endSession(pathId, sessionTimeMinutes) {
  const { data } = await client.post(
    `/learning-paths/${pathId}/end-session`,
    { session_time_minutes: sessionTimeMinutes }
  );
  return data;
}
