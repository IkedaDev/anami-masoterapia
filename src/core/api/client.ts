// src/core/api/client.ts
// Cliente HTTP público del navegador para anami-backend (solo lectura de disponibilidad).

export const API_CONFIG = {
  BASE_URL: (
    import.meta.env.PUBLIC_API_URL || "http://localhost:3000/v1"
  ).replace(/\/$/, ""),
  HEADERS: {
    Accept: "application/json",
  },
};

export const apiClient = {
  get: async <T>(
    endpoint: string,
    params?: Record<string, string>
  ): Promise<T> => {
    const url = new URL(`${API_CONFIG.BASE_URL}${endpoint}`);

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value) url.searchParams.append(key, value);
      });
    }

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: API_CONFIG.HEADERS,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`API Error (${response.status}): ${errorBody}`);
    }

    return await response.json();
  },
};
