import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TaskModal } from "../TaskModal";
import { Task } from "../../../../App/Types/Type";

const mockOnSave = vi.fn();
const mockOnDelete = vi.fn();
const mockOnClose = vi.fn();

const baseTask: Task = {
  _id: "task-1",
  title: "Test Task",
  columnId: "col-1",
  boardId: "board-1",
  order: 0,
};

describe("TaskModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOnSave.mockReset();
    mockOnDelete.mockReset();
    mockOnClose.mockReset();
  });

  it("does not render when isOpen is false", () => {
    const { queryByTestId } = render(
      <TaskModal
        isOpen={false}
        task={baseTask}
        columnId="col-1"
        boardId="board-1"
        onClose={mockOnClose}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
      />
    );
    expect(queryByTestId("modal-dialog")).not.toBeInTheDocument();
  });

  it("renders modal with task title when isOpen is true", () => {
    render(
      <TaskModal
        isOpen={true}
        task={baseTask}
        columnId="col-1"
        boardId="board-1"
        onClose={mockOnClose}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.getByTestId("modal-title-input")).toHaveValue("Test Task");
  });

  it("renders deadline picker when task has deadline", () => {
    const taskWithDeadline: Task = {
      ...baseTask,
      deadline: "2027-01-15T14:30:00.000Z",
    };
    render(
      <TaskModal
        isOpen={true}
        task={taskWithDeadline}
        columnId="col-1"
        boardId="board-1"
        onClose={mockOnClose}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.getByTestId("modal-date-picker")).toBeInTheDocument();
  });

  it("renders description section when task has description", () => {
    const taskWithDesc: Task = {
      ...baseTask,
      description: "Test description",
    };
    render(
      <TaskModal
        isOpen={true}
        task={taskWithDesc}
        columnId="col-1"
        boardId="board-1"
        onClose={mockOnClose}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.getByTestId("modal-description-section")).toBeInTheDocument();
  });

  it("renders tags section when task has tags", () => {
    const taskWithTags: Task = {
      ...baseTask,
      tags: [{ title: "Important", color: "#FF6B6B" }],
    };
    render(
      <TaskModal
        isOpen={true}
        task={taskWithTags}
        columnId="col-1"
        boardId="board-1"
        onClose={mockOnClose}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.getByTestId("tag-badge")).toBeInTheDocument();
  });

  it("renders delete button when task exists", () => {
    render(
      <TaskModal
        isOpen={true}
        task={baseTask}
        columnId="col-1"
        boardId="board-1"
        onClose={mockOnClose}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.getByTestId("modal-delete-task-btn")).toBeInTheDocument();
  });

  it("does not render delete button for new task", () => {
    render(
      <TaskModal
        isOpen={true}
        task={undefined}
        columnId="col-1"
        boardId="board-1"
        onClose={mockOnClose}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.queryByTestId("modal-delete-task-btn")).not.toBeInTheDocument();
  });

  it("calls onClose when cancel button is clicked", () => {
    render(
      <TaskModal
        isOpen={true}
        task={baseTask}
        columnId="col-1"
        boardId="board-1"
        onClose={mockOnClose}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
      />
    );
    fireEvent.click(screen.getByTestId("modal-cancel-btn"));
    expect(mockOnClose).toHaveBeenCalled();
  });

  it("shows error when saving without title", () => {
    render(
      <TaskModal
        isOpen={true}
        task={undefined}
        columnId="col-1"
        boardId="board-1"
        onClose={mockOnClose}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
      />
    );
    fireEvent.click(screen.getByTestId("modal-save-btn"));
    expect(screen.getByText("Название задачи обязательно")).toBeInTheDocument();
  });
});
