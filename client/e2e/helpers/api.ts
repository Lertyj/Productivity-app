import { APIRequestContext } from "@playwright/test";

export interface TestColumn {
  id: string;
  title: string;
  boardId: string;
  order: number;
  taskIds: string[];
}

export interface TestTask {
  id: string;
  title: string;
  columnId: string;
  boardId: string;
  order: number;
  description?: string;
  deadline?: string;
  tags?: { title: string; color: string }[];
}

/**
 * Create a column via API.
 */
export async function createColumnViaApi(
  request: APIRequestContext,
  title: string,
  boardId: string,
  order?: number,
): Promise<TestColumn> {
  const res = await request.post("/api/columns", {
    data: { title, boardId, order: order ?? 0 },
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Create column failed: ${res.status()} ${body}`);
  }
  const data = await res.json();
  const column = data.data || data;
  return {
    id: column._id || column.id,
    title: column.title,
    boardId: column.boardId,
    order: column.order,
    taskIds: column.taskIds || [],
  };
}

/**
 * Get columns for a board via API.
 */
export async function getColumnsViaApi(
  request: APIRequestContext,
  boardId: string,
): Promise<TestColumn[]> {
  const res = await request.get(`/api/columns/board/${boardId}`);
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Get columns failed: ${res.status()} ${body}`);
  }
  const data = await res.json();
  return data.data || data;
}

/**
 * Create a task via API.
 */
export async function createTaskViaApi(
  request: APIRequestContext,
  payload: {
    title: string;
    columnId: string;
    boardId: string;
    order: number;
    description?: string;
    deadline?: string;
    tags?: { title: string; color: string }[];
  },
): Promise<TestTask> {
  const res = await request.post("/api/tasks", {
    data: payload,
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Create task failed: ${res.status()} ${body}`);
  }
  const data = await res.json();
  const task = data.data || data;
  return {
    id: task._id || task.id,
    title: task.title,
    columnId: task.columnId,
    boardId: task.boardId,
    order: task.order,
    description: task.description,
    deadline: task.deadline,
    tags: task.tags,
  };
}

/**
 * Get tasks for a column via API.
 */
export async function getTasksViaApi(
  request: APIRequestContext,
  columnId: string,
): Promise<TestTask[]> {
  const res = await request.get(`/api/tasks/column/${columnId}`);
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Get tasks failed: ${res.status()} ${body}`);
  }
  const data = await res.json();
  const tasks = data.data || data;
  return tasks.map((t: any) => ({
    id: t._id || t.id,
    title: t.title,
    columnId: t.columnId,
    boardId: t.boardId,
    order: t.order,
    description: t.description,
    deadline: t.deadline,
    tags: t.tags,
  }));
}

/**
 * Update a task via API.
 */
export async function updateTaskViaApi(
  request: APIRequestContext,
  taskId: string,
  updates: Record<string, unknown>,
): Promise<TestTask> {
  const res = await request.patch(`/api/tasks/${taskId}`, {
    data: updates,
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Update task failed: ${res.status()} ${body}`);
  }
  const data = await res.json();
  const task = data.data || data;
  return {
    id: task._id || task.id,
    title: task.title,
    columnId: task.columnId,
    boardId: task.boardId,
    order: task.order,
    description: task.description,
    deadline: task.deadline,
    tags: task.tags,
  };
}

/**
 * Delete a task via API.
 */
export async function deleteTaskViaApi(
  request: APIRequestContext,
  taskId: string,
): Promise<void> {
  const res = await request.delete(`/api/tasks/${taskId}`);
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Delete task failed: ${res.status()} ${body}`);
  }
}

/**
 * Move a task via API.
 */
export async function moveTaskViaApi(
  request: APIRequestContext,
  taskId: string,
  columnId: string,
  order: number,
): Promise<void> {
  const res = await request.patch(`/api/tasks/${taskId}/move`, {
    data: { columnId, order },
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Move task failed: ${res.status()} ${body}`);
  }
}

/**
 * Reorder columns via API.
 */
export async function reorderColumnsViaApi(
  request: APIRequestContext,
  boardId: string,
  columnOrders: { columnId: string; order: number }[],
): Promise<void> {
  const res = await request.patch(`/api/columns/board/${boardId}/reorder`, {
    data: { columnOrders },
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Reorder columns failed: ${res.status()} ${body}`);
  }
}
