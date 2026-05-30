import client from "./client";

export async function createBlueprint(body) {
  const { data } = await client.post("/exams/blueprint", body);
  return data;
}

export async function updateBlueprint(examId, topics, matrix) {
  const { data } = await client.put(`/exams/${examId}/blueprint`, {
    topics,
    matrix,
  });
  return data;
}

export async function generateExam(examId) {
  const { data } = await client.post(`/exams/${examId}/generate`);
  return data;
}

export async function getExams(params = {}) {
  const { data } = await client.get("/exams/", { params });
  return data;
}

export async function getExam(examId) {
  const { data } = await client.get(`/exams/${examId}`);
  return data;
}

export async function getExamDetail(examId) {
  const { data } = await client.get(`/exams/${examId}/detail`);
  return data;
}

export async function deleteExam(examId) {
  await client.delete(`/exams/${examId}`);
}

export async function submitExam(examId, answers, timeTakenSeconds) {
  const { data } = await client.post(`/exams/${examId}/submit`, {
    answers,
    time_taken_seconds: timeTakenSeconds,
  });
  return data;
}

export async function getAttempts(examId) {
  const { data } = await client.get(`/exams/${examId}/attempts`);
  return data;
}

export async function downloadExamPdf(examId, includeAnswers = false) {
  const { data } = await client.get(
    `/exams/${examId}/pdf?answers=${includeAnswers}`,
    { responseType: "blob" }
  );
  return data;
}
