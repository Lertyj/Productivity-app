import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TaskCard } from "../TaskCard";
import { Task } from "../../../../App/Types/Type";

const baseTask: Task = {
  _id: "task-1",
  title: "Test Task",
  columnId: "col-1",
  boardId: "board-1",
  order: 0,
};

describe("TaskCard", () => {
  const mockOnEdit = vi.fn();
  const mockOnDelete = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockOnEdit.mockReset();
    mockOnDelete.mockReset();
  });

  it("renders compact card with only title", () => {
    render(
      <TaskCard
        task={baseTask}
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.getByTestId("task-title")).toHaveTextContent("Test Task");
    expect(screen.queryByTestId("task-deadline")).not.toBeInTheDocument();
    expect(screen.queryByTestId("task-description")).not.toBeInTheDocument();
    expect(screen.queryByTestId("task-tags")).not.toBeInTheDocument();
  });

  it("renders deadline when present", () => {
    const taskWithDeadline: Task = {
      ...baseTask,
      deadline: "2027-06-15T10:00:00.000Z",
    };
    render(
      <TaskCard
        task={taskWithDeadline}
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.getByTestId("task-deadline")).toBeInTheDocument();
  });

  it("renders tags when present", () => {
    const taskWithTags: Task = {
      ...baseTask,
      tags: [{ title: "Important", color: "#FF6B6B" }],
    };
    render(
      <TaskCard
        task={taskWithTags}
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.getByText("Important")).toBeInTheDocument();
  });

  it("renders description when present", () => {
    const taskWithDesc: Task = {
      ...baseTask,
      description: "Test description",
    };
    render(
      <TaskCard
        task={taskWithDesc}
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
      />
    );
    expect(screen.getByTestId("task-description")).toBeInTheDocument();
  });

  it("calls onEdit when edit button is clicked", () => {
    render(
      <TaskCard
        task={baseTask}
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
      />
    );
    fireEvent.click(screen.getByTestId("task-edit-btn"));
    expect(mockOnEdit).toHaveBeenCalledWith(baseTask);
  });

  it("calls onDelete when delete button is clicked", () => {
    render(
      <TaskCard
        task={baseTask}
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
      />
    );
    fireEvent.click(screen.getByTestId("task-delete-btn"));
    expect(mockOnDelete).toHaveBeenCalledWith("task-1");
  });

  it("edit and delete buttons exist", () => {
    render(
      <TaskCard
        task={baseTask}
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
      />
    );
    const editBtn = screen.getByTestId("task-edit-btn");
    const deleteBtn = screen.getByTestId("task-delete-btn");
    expect(editBtn).toBeInTheDocument();
    expect(deleteBtn).toBeInTheDocument();
  });
});
