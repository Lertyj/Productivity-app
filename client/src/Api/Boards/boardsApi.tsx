const BASE_URL = process.env.REACT_APP_API_URL;
import { Board, BoardWithColumns } from "../../App/Types/Type";

async function handleResponse(response: Response): Promise<any> {
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return await response.json();
  }
  return await response.text();
}

export const createBoard = async (boardName: string): Promise<Board> => {
  try {
    const response = await fetch(`${BASE_URL}/api/boards`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: boardName }),
    });

    if (!response.ok) {
      const data = await handleResponse(response);
      throw new Error(data.error || data.message || "Ошибка сервера");
    }

    const data = await handleResponse(response);
    return data.data || data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error("Ошибка:", error.message);
      throw error;
    } else {
      throw new Error("Неизвестная ошибка");
    }
  }
};

export const getMyBoards = async (): Promise<Board[]> => {
  try {
    const response = await fetch(`${BASE_URL}/api/boards`, {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ошибка ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    return data.data || data;
  } catch (error: unknown) {
    if (error instanceof Error) throw error;
    throw new Error("Непредвиденная ошибка при получении досок");
  }
};

export const getBoardById = async (
  boardId: string,
): Promise<BoardWithColumns> => {
  try {
    const response = await fetch(`${BASE_URL}/api/boards/${boardId}`, {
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
    throw new Error("Неизвестная ошибка при получении доски");
  }
};

export const updateBoard = async (
  boardId: string,
  updates: { title?: string; description?: string },
): Promise<Board> => {
  try {
    const response = await fetch(`${BASE_URL}/api/boards/${boardId}`, {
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
    throw new Error("Неизвестная ошибка при обновлении доски");
  }
};

export const deleteBoard = async (boardId: string): Promise<void> => {
  try {
    const response = await fetch(`${BASE_URL}/api/boards/${boardId}`, {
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
    throw new Error("Неизвестная ошибка при удалении доски");
  }
};
