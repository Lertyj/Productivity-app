import React, {
  useEffect,
  useState,
  useCallback,
} from "react";
import { useParams, useNavigate } from "react-router-dom";
import style from "./BoardPage.module.css";
import {
  getBoardById,
  deleteBoard,
  updateBoard,
} from "../../Api/Boards/boardsApi";
import {
  createColumn,
  getColumnsByBoard,
  updateColumn,
  deleteColumn,
  reorderColumns,
} from "../../Api/Boards/columnsApi";
import {
  getTasksByColumn,
  updateTask,
  deleteTask,
  moveTask,
} from "../../Api/Boards/tasksApi";
import { Board, Column, Task, BoardWithColumns } from "../../App/Types/Type";
import {
  TaskCard,
  TaskModal,
} from "../../Components/Board/Task";

type DragItem = {
  type: "task" | "column";
  id: string;
  sourceColumnId?: string;
  sourceIndex?: number;
};

const BoardPage: React.FC = () => {
  const { boardId } = useParams<{ boardId: string }>();
  const navigate = useNavigate();

  const [board, setBoard] = useState<BoardWithColumns | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingBoardTitle, setEditingBoardTitle] = useState(false);
  const [boardTitle, setBoardTitle] = useState("");

  const [addingColumn, setAddingColumn] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState("");

  const [dragUI, setDragUI] = useState<{
    draggingItem: DragItem | null;
    hoverColumnId: string | null;
    hoverTaskIdx: number | null;
  }>({ draggingItem: null, hoverColumnId: null, hoverTaskIdx: null });

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTask, setModalTask] = useState<Task | undefined>(undefined);
  const [modalColumnId, setModalColumnId] = useState<string | null>(null);

  const loadBoard = useCallback(async () => {
    if (!boardId) return;
    setLoading(true);
    try {
      const data = await getBoardById(boardId);
      setBoard(data);
      setBoardTitle(data.title);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки доски");
    } finally {
      setLoading(false);
    }
  }, [boardId]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const handleCreateColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardId || !newColumnTitle.trim()) return;

    try {
      const columns = board?.columns || [];
      const order = columns.length;
      const newColumn = await createColumn(
        newColumnTitle.trim(),
        boardId,
        order,
      );

      setBoard((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          columns: [
            ...prev.columns,
            { ...newColumn, tasks: [] },
          ],
        };
      });
      setAddingColumn(false);
      setNewColumnTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка создания колонки");
    }
  };

  const handleDeleteColumn = async (columnId: string) => {
    if (!confirm("Удалить колонку и все задачи в ней?")) return;
    try {
      await deleteColumn(columnId);
      setBoard((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          columns: prev.columns.filter((c) => c._id !== columnId),
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления колонки");
    }
  };

  const handleReorderColumns = useCallback(async () => {
    if (!boardId || !board) return;
    const columnOrders = board.columns.map((col, index) => ({
      columnId: col._id,
      order: index,
    }));
    try {
      await reorderColumns(boardId, columnOrders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка обновления порядка");
    }
  }, [boardId, board]);

  const handleUpdateTask = async (
    taskId: string,
    updates: { title?: string; description?: string },
  ) => {
    try {
      const updated = await updateTask(taskId, updates);
      setBoard((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          columns: prev.columns.map((c) => ({
            ...c,
            tasks: c.tasks.map((t) =>
              t._id === taskId ? { ...t, ...updated } : t,
            ),
          })),
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка обновления задачи");
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTask(taskId);
      setBoard((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          columns: prev.columns.map((c) => ({
            ...c,
            tasks: c.tasks.filter((t) => t._id !== taskId),
          })),
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления задачи");
    }
  };

  const handleOpenTaskModal = (columnId: string, task?: Task) => {
    setModalColumnId(columnId);
    setModalTask(task);
    setModalOpen(true);
  };

  const handleSaveTask = (savedTask: Task) => {
    setBoard((prev) => {
      if (!prev) return prev;
      const next = { ...prev };
      next.columns = next.columns.map((c) => {
        if (c._id === savedTask.columnId) {
          const existingIdx = c.tasks.findIndex((t) => t._id === savedTask._id);
          const updatedTasks = existingIdx >= 0
            ? c.tasks.map((t) => (t._id === savedTask._id ? savedTask : t))
            : [...c.tasks, savedTask];
          return { ...c, tasks: updatedTasks };
        }
        return c;
      });
      return next;
    });
    setModalOpen(false);
    setModalTask(undefined);
    setModalColumnId(null);
  };

  const handleDeleteTaskFromModal = (taskId: string) => {
    setBoard((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        columns: prev.columns.map((c) => ({
          ...c,
          tasks: c.tasks.filter((t) => t._id !== taskId),
        })),
      };
    });
    setModalOpen(false);
    setModalTask(undefined);
    setModalColumnId(null);
  };

  const handleMoveTask = async (
    taskId: string,
    sourceColumnId: string,
    destColumnId: string,
    order: number,
  ) => {
    try {
      await moveTask(taskId, destColumnId, order);

      const sourceColumn = board?.columns.find((c) => c._id === sourceColumnId);
      const task = sourceColumn?.tasks.find((t) => t._id === taskId);

      if (!task) return;

      setBoard((prev) => {
        if (!prev) return prev;
        const next = { ...prev };

        next.columns = next.columns.map((c) => {
          if (c._id === sourceColumnId) {
            return {
              ...c,
              tasks: c.tasks.filter((t) => t._id !== taskId),
            };
          }
          if (c._id === destColumnId) {
            return {
              ...c,
              tasks: [...c.tasks, { ...task, columnId: destColumnId }],
            };
          }
          return c;
        });

        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка перемещения");
      loadBoard();
    }
  };

  const handleDeleteBoard = async () => {
    if (!confirm("Удалить доску навсегда?")) return;
    if (!boardId) return;
    try {
      await deleteBoard(boardId);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления доски");
    }
  };

  const handleDragStart = (
    e: React.DragEvent,
    item: DragItem,
  ) => {
    e.dataTransfer.setData("type", item.type);
    e.dataTransfer.setData("id", item.id);
    if (item.sourceColumnId) {
      e.dataTransfer.setData("sourceColumnId", item.sourceColumnId);
    }
    if (item.sourceIndex !== undefined) {
      e.dataTransfer.setData("sourceIndex", String(item.sourceIndex));
    }
    e.dataTransfer.effectAllowed = "move";
    setDragUI({ draggingItem: item, hoverColumnId: null, hoverTaskIdx: null });
  };

  const handleDragEnd = () => {
    setDragUI({ draggingItem: null, hoverColumnId: null, hoverTaskIdx: null });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleColumnDragOver = (
    e: React.DragEvent,
    columnId: string,
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragUI(prev => ({ ...prev, hoverColumnId: columnId }));
  };

  const handleTaskDragOver = (
    e: React.DragEvent,
    columnId: string,
    index: number,
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragUI(prev => ({ ...prev, hoverColumnId: columnId, hoverTaskIdx: index }));
  };

  const handleDrop = async (
    e: React.DragEvent,
    targetColumnId: string,
    targetIndex: number,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const item = dragUI.draggingItem;
    if (!item) return;

    if (item.type === "task") {
      const sourceColumnId = e.dataTransfer.getData("sourceColumnId");
      const sourceIndex = parseInt(
        e.dataTransfer.getData("sourceIndex") || "0",
        10,
      );

      if (
        sourceColumnId === targetColumnId &&
        sourceIndex === targetIndex
      ) {
        return;
      }

      const sourceColumn = board?.columns.find((c) => c._id === sourceColumnId);
      const task = sourceColumn?.tasks.find((t) => t._id === item.id);

      if (!task) return;

      setBoard((prev) => {
        if (!prev) return prev;
        const next = { ...prev };

        if (sourceColumnId === targetColumnId) {
          // Перестановка внутри одной колонки
          next.columns = next.columns.map((c) => {
            if (c._id === sourceColumnId) {
              const tasks = [...c.tasks];
              const [removed] = tasks.splice(sourceIndex, 1);
              if (removed) {
                const insertIdx =
                  sourceIndex < targetIndex ? targetIndex - 1 : targetIndex;
                tasks.splice(insertIdx, 0, { ...removed, columnId: targetColumnId });
              }
              return { ...c, tasks };
            }
            return c;
          });
        } else {
          // Перемещение между колонками
          next.columns = next.columns.map((c) => {
            if (c._id === sourceColumnId) {
              return {
                ...c,
                tasks: c.tasks.filter((t) => t._id !== item.id),
              };
            }
            if (c._id === targetColumnId) {
              const tasks = [...c.tasks];
              tasks.splice(targetIndex, 0, { ...task, columnId: targetColumnId });
              return { ...c, tasks };
            }
            return c;
          });
        }
        return next;
      });

      try {
        await moveTask(item.id, targetColumnId, targetIndex);
      } catch {
        loadBoard();
      }
    } else if (item.type === "column") {
      const sourceIndex = item.sourceIndex ?? 0;
      const columns = [...board!.columns];
      const [moved] = columns.splice(sourceIndex, 1);
      columns.splice(targetIndex, 0, moved);

      setBoard((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          columns: columns.map((c, i) => ({ ...c, order: i })),
        };
      });

      try {
        await reorderColumns(boardId!, [
          ...columns.map((c, i) => ({ columnId: c._id, order: i })),
        ]);
      } catch {
        loadBoard();
      }
    }

    setDragUI({ draggingItem: null, hoverColumnId: null, hoverTaskIdx: null });
  };

  if (loading)
    return <div className={style.boardLoading}>Загрузка...</div>;
  if (!board)
    return (
      <div className={style.boardError}>
        {error || "Доска не найдена"}
      </div>
    );

  return (
    <div className={style.boardPage}>
      <div className={style.boardHeader}>
        <div className={style.boardTitleSection}>
          {editingBoardTitle ? (
            <input
              className={style.boardTitleInput}
              value={boardTitle}
              onChange={(e) => setBoardTitle(e.target.value)}
              onBlur={() => setEditingBoardTitle(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setEditingBoardTitle(false);
                  if (boardId && boardTitle.trim()) {
                    updateBoard(boardId, {
                      title: boardTitle.trim(),
                    }).then((updated) => {
                      setBoard((prev) =>
                        prev ? { ...prev, title: updated.title } : prev,
                      );
                    });
                  }
                }
              }}
              autoFocus
            />
          ) : (
            <h1
              onDoubleClick={() => setEditingBoardTitle(true)}
              className={style.boardTitle}
            >
              {board.title}
            </h1>
          )}
          <button
            className={style.btnDeleteBoard}
            onClick={handleDeleteBoard}
            title="Удалить доску"
          >
            🗑️
          </button>
        </div>
        <div className={style.boardActions}>
          <button
            className={style.btnAddColumn}
            onClick={() => setAddingColumn(true)}
          >
            + Добавить колонку
          </button>
        </div>
      </div>

      {error && <div className={style.boardErrorMessage}>{error}</div>}

      {addingColumn && boardId ? (
        <form className={style.addColumnForm} onSubmit={handleCreateColumn}>
          <input
            className={style.addColumnInput}
            value={newColumnTitle}
            onChange={(e) => setNewColumnTitle(e.target.value)}
            placeholder="Название колонки"
            autoFocus
          />
          <button type="submit" className={style.btnAddColumnSubmit}>
            Создать
          </button>
          <button
            type="button"
            className={style.btnCancel}
            onClick={() => setAddingColumn(false)}
          >
            Отмена
          </button>
        </form>
      ) : null}

      <div
        className={style.columnsContainer}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        {board.columns.map((column, colIndex) => {
          const isDraggingCol =
            dragUI.draggingItem?.type === "column" &&
            dragUI.draggingItem.id === column._id;

          return (
            <div
              key={column._id}
              className={`${style.column} ${
                isDraggingCol ? style.columnDragging : ""
              }`}
              data-testid={`column-${column._id}`}
              draggable
              onDragStart={(e) => {
                e.stopPropagation();
                handleDragStart(e, {
                  type: "column",
                  id: column._id,
                  sourceIndex: colIndex,
                })
              }}
              onDragEnd={handleDragEnd}
              onDragOver={(e) => handleColumnDragOver(e, column._id)}
              onDrop={(e) => {
                e.stopPropagation();
                handleDrop(e, column._id, colIndex);
              }}
            >
              <div className={style.columnHeader}>
                <h3
                  data-testid="column-title"
                  onDoubleClick={() => {
                    const newTitle = prompt(
                      "Новое название колонки:",
                      column.title,
                    );
                    if (newTitle && newTitle !== column.title) {
                      updateColumn(column._id, { title: newTitle }).then(
                        (updated) => {
                          setBoard((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              columns: prev.columns.map((c) =>
                                c._id === column._id
                                  ? { ...c, title: updated.title }
                                  : c,
                              ),
                            };
                          });
                        },
                      );
                    }
                  }}
                  className={style.columnTitle}
                >
                  {column.title}
                </h3>
                <button
                  className={style.btnDeleteColumn}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteColumn(column._id);
                  }}
                  title="Удалить колонку"
                >
                  ×
                </button>
              </div>

              <div
                className={style.tasksList}
                onDragOver={(e) =>
                  handleTaskDragOver(e, column._id, column.tasks.length)
                }
                onDrop={(e) => {
                  e.stopPropagation();
                  handleDrop(e, column._id, column.tasks.length);
                }}
              >
                {column.tasks.map((task, index) => {
                  const isDraggingTask =
                    dragUI.draggingItem?.type === "task" &&
                    dragUI.draggingItem.id === task._id;
                  const isHoveringTask =
                    dragUI.hoverColumnId === column._id &&
                    dragUI.hoverTaskIdx === index &&
                    dragUI.draggingItem?.type === "task";

                  return (
                    <TaskCard
                      key={task._id}
                      task={task}
                      isDragging={isDraggingTask}
                      isHovering={isHoveringTask}
                      onEdit={(t) => handleOpenTaskModal(column._id, t)}
                      onDelete={(taskId) => {
                        handleDeleteTask(taskId);
                        setModalOpen(false);
                        setModalTask(undefined);
                      }}
                      onDragStart={(e) => {
                        e.stopPropagation();
                        handleDragStart(e, {
                          type: "task",
                          id: task._id,
                          sourceColumnId: column._id,
                          sourceIndex: index,
                        })
                      }}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) =>
                        handleTaskDragOver(e, column._id, index)
                      }
                      onDrop={(e) => {
                        e.stopPropagation();
                        handleDrop(e, column._id, index);
                      }}
                    />
                  );
                })}

                <button
                  className={style.btnAddTask}
                  onClick={() => handleOpenTaskModal(column._id)}
                >
                  + Добавить задачу
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <TaskModal
        isOpen={modalOpen}
        task={modalTask}
        columnId={modalColumnId || boardId || ""}
        boardId={boardId || ""}
        onClose={() => {
          setModalOpen(false);
          setModalTask(undefined);
          setModalColumnId(null);
        }}
        onSave={handleSaveTask}
        onDelete={handleDeleteTaskFromModal}
      />
    </div>
  );
};

export default BoardPage;
