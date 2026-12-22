import React, { useState, useCallback, useEffect } from "react";
import style from "./Task.module.css";
import { Task } from "../../../App/Types/Type";
import { DatePicker } from "./DatePicker";
import { TimeInput } from "./TimeInput";
import { TagEditor } from "./TagEditor";
import { DescriptionSection } from "./DescriptionSection";
import { TagsSection } from "./TagsSection";
import { ConfirmDialog } from "./ConfirmDialog";
import {
  createTask,
  updateTask,
  deleteTask,
} from "../../../Api/Boards/tasksApi";

export interface TaskModalProps {
  isOpen: boolean;
  task?: Task;
  columnId: string;
  boardId: string;
  onClose: () => void;
  onSave: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

const INITIAL_TAGS: { title: string; color: string }[] = [];

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  task,
  columnId,
  boardId,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState(task?.title || "");
  const [description, setDescription] = useState(task?.description || "");
  const [deadline, setDeadline] = useState(
    task?.deadline ? new Date(task.deadline).toISOString().split("T")[0] : null
  );
  const [time, setTime] = useState(
    task?.deadline ? new Date(task.deadline).toTimeString().slice(0, 5) : ""
  );
  const [tags, setTags] = useState(task?.tags || INITIAL_TAGS);
  const [editingTagIdx, setEditingTagIdx] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!task;

  // Sync form state when the modal opens or the task changes
  useEffect(() => {
    if (!isOpen || !task) return;
    setTitle(task.title || "");
    setDescription(task.description || "");

    if (task.deadline) {
      const d = new Date(task.deadline);
      // Local date parts (avoid UTC shift)
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      setDeadline(`${y}-${m}-${day}`);
      const h = String(d.getHours()).padStart(2, "0");
      const min = String(d.getMinutes()).padStart(2, "0");
      setTime(`${h}:${min}`);
    } else {
      setDeadline(null);
      setTime("");
    }
    setTags(task.tags ? [...task.tags] : INITIAL_TAGS);
    setEditingTagIdx(null);
  }, [isOpen, task]);

  const handleSave = useCallback(async () => {
    if (!title.trim()) {
      setError("Название задачи обязательно");
      return;
    }

    setLoading(true);
    setError(null);

    let deadlineStr: string | null = null;
    if (deadline) {
      const [y, m, d] = deadline.split("-").map(Number);
      const [h, min] = time ? time.split(":").map(Number) : [0, 0];
      const dateObj = new Date(y, m - 1, d, h || 0, min || 0);
      if (!isNaN(dateObj.getTime())) {
        deadlineStr = dateObj.toISOString();
      } else {
        setError("Некорректная дата или время");
        setLoading(false);
        return;
      }
    }

    try {
      if (isEditing && task) {
        const updated = await updateTask(task._id, {
          title: title.trim(),
          description: description.trim() || undefined,
          deadline: deadlineStr || null,
          tags,
        });
        onSave(updated);
      } else {
        const created = await createTask(
          title.trim(),
          columnId,
          boardId,
          0,
          description.trim() || undefined,
          deadlineStr || undefined,
          tags.length > 0 ? tags : undefined
        );
        onSave(created);
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка сохранения задачи"
      );
    } finally {
      setLoading(false);
    }
  }, [
    title,
    description,
    deadline,
    time,
    tags,
    isEditing,
    task,
    columnId,
    boardId,
    onSave,
    onClose,
  ]);

  const handleDelete = useCallback(async () => {
    if (!task) return;
    setLoading(true);
    try {
      await deleteTask(task._id);
      onDelete(task._id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка удаления задачи"
      );
    } finally {
      setLoading(false);
    }
  }, [task, onDelete, onClose]);

  const handleAddTag = () => {
    const newTag: { title: string; color: string } = {
      title: "Новый тег",
      color: "#FFD93D",
    };
    setTags([...tags, newTag]);
    setEditingTagIdx(tags.length);
  };

  const handleEditTag = (tag: { title: string; color: string }, index: number) => {
    setEditingTagIdx(index);
  };

  const handleSaveTag = (updatedTag: { title: string; color: string }) => {
    if (editingTagIdx === null) return;
    setTags((prev) =>
      prev.map((t, i) => (i === editingTagIdx ? updatedTag : t))
    );
    setEditingTagIdx(null);
  };

  const handleDeleteTag = (index: number) => {
    setTags((prev) => prev.filter((_, i) => i !== index));
    if (editingTagIdx === index) {
      setEditingTagIdx(null);
    }
  };

  const handleUpdateDescription = (newDescription: string) => {
    setDescription(newDescription);
  };

  const handleDeleteDescription = () => {
    setDescription("");
  };

  if (!isOpen) return null;

  return (
    <div className={style.modalOverlay} onClick={onClose} data-testid="modal-overlay">
      <div className={style.modal} onClick={(e) => e.stopPropagation()} data-testid="modal-dialog">
        <div className={style.modalHeader}>
          <h3 className={style.modalTitle}>
            {isEditing ? "Редактировать задачу" : "Новая задача"}
          </h3>
          <button
            className={style.btnClose}
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <form className={style.modalBody} onSubmit={(e) => e.preventDefault()}>
          <div className={style.formGroup}>
            <label className={style.formLabel}>Заголовок</label>
            <input
              className={style.formInput}
              data-testid="modal-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className={style.formGroup}>
            <label className={style.formLabel}>Дата и время</label>
            <div className={style.dateTimeRow}>
              <DatePicker
                value={deadline}
                onChange={setDeadline}
                dataTestid="modal-date-picker"
              />
              <TimeInput value={time} onChange={setTime} />
            </div>
          </div>

          <DescriptionSection
            description={description}
            onSave={handleUpdateDescription}
            onDelete={handleDeleteDescription}
            dataTestid="modal-description-section"
          />

          <div className={style.formGroup}>
            <label className={style.formLabel}>Теги</label>
            <TagsSection
              tags={tags}
              onEditTag={handleEditTag}
              onDeleteTag={handleDeleteTag}
            />
            <button
              type="button"
              className={style.btnAddTag}
              onClick={handleAddTag}
            >
              + Добавить тег
            </button>
          </div>

          {editingTagIdx !== null && (
            <TagEditor
              tag={tags[editingTagIdx]}
              onSave={handleSaveTag}
              onDelete={() => {
                handleDeleteTag(editingTagIdx);
                setEditingTagIdx(null);
              }}
              onCancel={() => setEditingTagIdx(null)}
            />
          )}

          {error && (
            <div className={style.errorMessage}>{error}</div>
          )}

          <div className={style.modalActions}>
            <button
              type="button"
              className={style.btnCancel}
              data-testid="modal-cancel-btn"
              onClick={onClose}
            >
              Отмена
            </button>
            <button
              type="submit"
              className={style.btnSave}
              data-testid="modal-save-btn"
              onClick={handleSave}
              disabled={loading}
            >
              {loading ? "Сохранение..." : "Сохранить"}
            </button>
          </div>
        </form>

        {isEditing && (
          <div className={style.modalFooter}>
            <button
              className={style.btnDeleteModal}
              data-testid="modal-delete-task-btn"
              onClick={() => setShowDeleteConfirm(true)}
            >
              Удалить задачу
            </button>
          </div>
        )}

        <ConfirmDialog
          isOpen={showDeleteConfirm}
          title="Удаление задачи"
          message="Вы уверены, что хотите удалить эту задачу?"
          confirmLabel="Удалить"
          cancelLabel="Отмена"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      </div>
    </div>
  );
};

