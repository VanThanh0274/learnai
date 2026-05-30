import client from "./client";

export async function getDashboardStats() {
  const { data } = await client.get("/dashboard/stats");
  return data;
}

export async function getDashboardActivity() {
  const { data } = await client.get("/dashboard/activity");
  return data;
}

export async function getAchievements() {
  const { data } = await client.get("/dashboard/achievements");
  return data;
}

export async function getActivityChart() {
  const { data } = await client.get("/dashboard/activity-chart");
  return data;
}
