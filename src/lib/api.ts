const API_BASE_URL = "http://localhost:4000/api";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  count?: number;
  message?: string;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
  });

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "API request failed");
  }

  return result;
}

export const api = {
  health: () =>
    request<{
      success: boolean;
      service: string;
      status: string;
      database: string;
      timestamp: string;
    }>("/health"),

  trustStatus: () =>
    request<{
      success: boolean;
      network: string;
      status: string;
      blockchain: string;
      database: string;
    }>("/trust/status"),

  travelers: {
    getAll: () =>
      request<ApiResponse<unknown[]>>("/travelers"),

    getById: (travelerId: string) =>
      request<ApiResponse<unknown>>(`/travelers/${travelerId}`),

    create: (traveler: Record<string, unknown>) =>
      request<ApiResponse<unknown>>("/travelers", {
        method: "POST",
        body: JSON.stringify(traveler),
      }),
update: (travelerId: string, traveler: Record<string, unknown>) =>
  request<ApiResponse<unknown>>(`/travelers/${travelerId}`, {
    method: "PATCH",
    body: JSON.stringify(traveler),
  }),
  },

  bookings: {
    getAll: () =>
      request<ApiResponse<unknown[]>>("/bookings"),

    getById: (bookingId: string) =>
      request<ApiResponse<unknown>>(`/bookings/${bookingId}`),

    create: (booking: Record<string, unknown>) =>
      request<ApiResponse<unknown>>("/bookings", {
        method: "POST",
        body: JSON.stringify(booking),
      }),

    updateStatus: (bookingId: string, status: string) =>
      request<ApiResponse<unknown>>(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),

    delete: (bookingId: string) =>
      request<ApiResponse<unknown>>(`/bookings/${bookingId}`, {
        method: "DELETE",
      }),
  },
};
