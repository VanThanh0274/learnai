import client from "./client";

export const getSystemStats = async () => {
  const { data } = await client.get("/admin/stats");
  return data;
};

export const getUsers = async () => {
  const { data } = await client.get("/admin/users");
  return data;
};

export const updateUserRole = async (userId, role) => {
  const { data } = await client.put(`/admin/users/${userId}/role`, { role });
  return data;
};

export const deleteUser = async (userId) => {
  await client.delete(`/admin/users/${userId}`);
};
