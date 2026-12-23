const BASE_URL = process.env.REACT_APP_API_URL;

async function handleResponse(response: Response): Promise<any> {
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return await response.json();
  }
  return await response.text();
}

export interface CreatePomodoroSessionRequest {
  durationMinutes: number;
  completedAt: string;
  mode: "focus";
  kind?: "work" | "round";
  status?: "completed" | "aborted";
  roundId?: string;
  roundSettings?: {
    workCyclesTotal: number;
    cyclesBeforeLongBreak: number;
  };
  completedWorkIntervals?: number;
}

export interface PomodoroChartBar {
  label: string;
  completed: number;
  incomplete: number;
  total: number;
}

export interface PomodoroStatsResponse {
  totalCycles: number;
  completedCycles: number;
  incompleteCycles: number;
  todayCycles: number;
  periodCycles: number;
  chartData: PomodoroChartBar[];
}

export const createPomodoroSession = async (
  payload: CreatePomodoroSessionRequest
): Promise<{ success: boolean; data?: any; error?: string }> => {
  try {
    const response = await fetch(`${BASE_URL}/api/pomodoro/sessions`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await handleResponse(response);

    if (!response.ok) {
      return {
        success: false,
        error: data.error || data.message || "Ошибка сервера",
      };
    }

    return { success: true, data };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Неизвестная ошибка" };
  }
};

export const getPomodoroStats = async (
  period: "day" | "week" | "month" = "week",
  tz: string = Intl.DateTimeFormat().resolvedOptions().timeZone
): Promise<PomodoroStatsResponse> => {
  try {
    const response = await fetch(
      `${BASE_URL}/api/pomodoro/stats?period=${period}&tz=${encodeURIComponent(tz)}`,
      {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }

    const data = await handleResponse(response);
    return data.data || data;
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Неизвестная ошибка при получении статистики");
  }
};
