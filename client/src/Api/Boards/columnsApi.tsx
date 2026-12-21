const BASE_URL = process.env.REACT_APP_API_URL;
import { Column } from "../../App/Types/Type";

async function handleResponse(response: Response): Promise<any> {
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return await response.json();
  }
  return await response.text();
}

export const createColumn = async (
  title: string,
  boardId: string,
  order: number,
): Promise<Column> => {
  try {
    const response = await fetch(`${BASE_URL}/api/columns`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title, boardId, order }),
    });

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }

    const data = await handleResponse(response);
    return data.data || data;
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Неизвестная ошибка при создании колонки");
  }
};

export const getColumnsByBoard = async (
  boardId: string,
): Promise<Column[]> => {
  try {
    const response = await fetch(
      `${BASE_URL}/api/columns/board/${boardId}`,
      {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }

    const data = await handleResponse(response);
    return data.data || data;
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Неизвестная ошибка при получении колонок");
  }
};

export const updateColumn = async (
  columnId: string,
  updates: { title?: string; order?: number },
): Promise<Column> => {
  try {
    const response = await fetch(`${BASE_URL}/api/columns/${columnId}`, {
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
    throw new Error("Неизвестная ошибка при обновлении колонки");
  }
};

export const deleteColumn = async (columnId: string): Promise<void> => {
  try {
    const response = await fetch(`${BASE_URL}/api/columns/${columnId}`, {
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
    throw new Error("Неизвестная ошибка при удалении колонки");
  }
};

export const reorderColumns = async (
  boardId: string,
  columnOrders: { columnId: string; order: number }[],
): Promise<void> => {
  try {
    const response = await fetch(
      `${BASE_URL}/api/columns/board/${boardId}/reorder`,
      {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ columnOrders }),
      },
    );

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Неизвестная ошибка при обновлении порядка колонок");
  }
};
