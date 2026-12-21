const BASE_URL = process.env.REACT_APP_API_URL;
import { Task } from "../../App/Types/Type";

async function handleResponse(response: Response): Promise<any> {
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return await response.json();
  }
  return await response.text();
}

export const createTask = async (
  title: string,
  columnId: string,
  boardId: string,
  order: number,
  description?: string,
  deadline?: string,
  tags?: { title: string; color: string }[],
): Promise<Task> => {
  try {
    const response = await fetch(`${BASE_URL}/api/tasks`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title, description, deadline, tags, columnId, boardId, order }),
    });

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }

    const data = await handleResponse(response);
    return data.data || data;
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Неизвестная ошибка при создании задачи");
  }
};

export const getTasksByColumn = async (
  columnId: string,
): Promise<Task[]> => {
  try {
    const response = await fetch(`${BASE_URL}/api/tasks/column/${columnId}`, {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }

    const data = await handleResponse(response);
    return data.data || data;
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Неизвестная ошибка при получении задач");
  }
};

export const updateTask = async (
  taskId: string,
  updates: {
    title?: string;
    description?: string;
    deadline?: string | null;
    tags?: { title: string; color: string }[];
    columnId?: string;
    order?: number;
  },
): Promise<Task> => {
  try {
    const response = await fetch(`${BASE_URL}/api/tasks/${taskId}`, {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }

    const data = await handleResponse(response);
    return data.data || data;
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Неизвестная ошибка при обновлении задачи");
  }
};

export const deleteTask = async (taskId: string): Promise<void> => {
  try {
    const response = await fetch(`${BASE_URL}/api/tasks/${taskId}`, {
      method: "DELETE",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Неизвестная ошибка при удалении задачи");
  }
};

export const moveTask = async (
  taskId: string,
  columnId: string,
  order: number,
): Promise<Task> => {
  try {
    const response = await fetch(`${BASE_URL}/api/tasks/${taskId}/move`, {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ columnId, order }),
    });

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }

    const data = await handleResponse(response);
    return data.data || data;
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Неизвестная ошибка при перемещении задачи");
  }
};
