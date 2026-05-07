export type ApiError = { message: string; code?: string };

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001"}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    credentials: "include",
  });

  if (!res.ok) {
    let message = `Request failed: ${res.status}`;
    try {
      const body = await res.json();
      message = body?.message ?? message;
    } catch {
      // ignore
    }
    throw { message } as ApiError;
  }

  return (await res.json()) as T;
}

export async function getMe() {
  return apiFetch<{ id: string; email: string }>("/me", { method: "GET" });
}

export async function login(payload: { email: string }) {
  return apiFetch<{ ok: true; user: { id: string; email: string } }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logout() {
  return apiFetch<{ ok: true }>("/auth/logout", { method: "POST" });
}

export async function listTemplates(roleMode?: "sales" | "marketing") {
  const url = roleMode ? `/templates?roleMode=${encodeURIComponent(roleMode)}` : "/templates";
  return apiFetch<{ builtin: unknown[]; custom: unknown[] }>(url, { method: "GET" });
}

export async function listWorkflowRuns(limit = 20) {
  return apiFetch<{ id: string; createdAt: string; status: string; errorMessage: string | null; template: { id: string; name: string; roleMode: string } }[]>(
    `/workflows/runs?limit=${encodeURIComponent(String(limit))}`,
    { method: "GET" }
  );
}

export async function runWorkflow(payload: unknown) {
  return apiFetch<{ result: unknown }>("/workflows/run", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function aiChat(payload: unknown) {
  return apiFetch<{ message: string; structured?: unknown }>("/ai/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

