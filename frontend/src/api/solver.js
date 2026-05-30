import client from "./client";

/**
 * Stream solution via POST SSE.
 * Returns an object with read() async generator and abort().
 */
export function solveProblem(problemText) {
  const controller = new AbortController();
  const token = localStorage.getItem("token");

  const responsePromise = fetch(`${client.defaults.baseURL}/solver/solve`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      Accept: "text/event-stream",
    },
    body: JSON.stringify({ problem_text: problemText }),
    signal: controller.signal,
  });

  async function* read() {
    const response = await responsePromise;
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const payload = line.slice(6).trim();
        if (payload === "[DONE]") return;
        try {
          const parsed = JSON.parse(payload);
          if (parsed.error) throw new Error(parsed.error);
          if (parsed.content) yield parsed.content;
        } catch (e) {
          if (e.message && !e.message.includes("JSON")) throw e;
        }
      }
    }
  }

  return { read, abort: () => controller.abort() };
}

export async function getSolverHistory() {
  const { data } = await client.get("/solver/history");
  return data;
}

export async function getSolution(solutionId) {
  const { data } = await client.get(`/solver/${solutionId}`);
  return data;
}
