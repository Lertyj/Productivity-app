import React from "react";
import style from "./Task.module.css";
import { TagsSection } from "./TagsSection";
import { DescriptionSection } from "./DescriptionSection";
import { Task } from "../../../App/Types/Type";

export interface TaskCardProps {
  task: Task;
  isDragging?: boolean;
  isHovering?: boolean;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  isDragging = false,
  isHovering = false,
  onEdit,
  onDelete,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}) => {
  const formattedDeadline = task.deadline
    ? new Date(task.deadline).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      className={`${style.taskCard} ${
        isDragging ? style.taskDragging : ""
      } ${isHovering ? style.taskHover : ""}`}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className={style.taskCardHeader}>
        <h4 className={style.taskTitle} data-testid="task-title">{task.title}</h4>
        <div className={style.taskActions}>
          <button
            className={style.btnEdit}
            data-testid="task-edit-btn"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(task);
            }}
          >
            ✎
          </button>
          <button
            className={style.btnDelete}
            data-testid="task-delete-btn"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(task._id);
            }}
          >
            ×
          </button>
        </div>
      </div>

      {formattedDeadline && (
        <div className={style.taskDeadline} data-testid="task-deadline">
          <span className={style.deadlineIcon}>📅</span>
          <span className={style.deadlineText}>{formattedDeadline}</span>
        </div>
      )}

      {task.tags && task.tags.length > 0 && (
        <TagsSection tags={task.tags} data-testid="task-tags" />
      )}

      {task.description && (
        <div className={style.taskDescription} data-testid="task-description">
          <span className={style.descIcon}>📝</span>
          <span className={style.descText}>{task.description}</span>
        </div>
      )}
    </div>
  );
};
