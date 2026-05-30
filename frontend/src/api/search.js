import client from "./client";

export const globalSearch = async (query, type = null) => {
  const { data } = await client.get("/search/", {
    params: { q: query, type },
  });
  return data;
};
