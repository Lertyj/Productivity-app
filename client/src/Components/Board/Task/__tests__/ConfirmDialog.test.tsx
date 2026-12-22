import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConfirmDialog } from "../ConfirmDialog";

describe("ConfirmDialog", () => {
  const mockOnConfirm = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockOnConfirm.mockReset();
    mockOnCancel.mockReset();
  });

  it("does not render when isOpen is false", () => {
    const { queryByTestId } = render(
      <ConfirmDialog
        isOpen={false}
        title="Title"
        message="Message"
        onConfirm={mockOnConfirm}
        onCancel={mockOnCancel}
      />
    );
    expect(queryByTestId("confirm-confirm-btn")).not.toBeInTheDocument();
    expect(queryByTestId("confirm-cancel-btn")).not.toBeInTheDocument();
  });

  it("renders title and message when isOpen is true", () => {
    render(
      <ConfirmDialog
        isOpen={true}
        title="Delete Task"
        message="Are you sure?"
        onConfirm={mockOnConfirm}
        onCancel={mockOnCancel}
      />
    );
    expect(screen.getByText("Delete Task")).toBeInTheDocument();
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
  });

  it("calls onConfirm when confirm button is clicked", () => {
    render(
      <ConfirmDialog
        isOpen={true}
        title="Delete Task"
        message="Are you sure?"
        onConfirm={mockOnConfirm}
        onCancel={mockOnCancel}
      />
    );
    fireEvent.click(screen.getByTestId("confirm-confirm-btn"));
    expect(mockOnConfirm).toHaveBeenCalled();
  });

  it("calls onCancel when cancel button is clicked", () => {
    render(
      <ConfirmDialog
        isOpen={true}
        title="Delete Task"
        message="Are you sure?"
        onConfirm={mockOnConfirm}
        onCancel={mockOnCancel}
      />
    );
    fireEvent.click(screen.getByTestId("confirm-cancel-btn"));
    expect(mockOnCancel).toHaveBeenCalled();
  });

  it("uses custom confirm and cancel labels", () => {
    render(
      <ConfirmDialog
        isOpen={true}
        title="Confirm"
        message="Proceed?"
        confirmLabel="Yes, delete"
        cancelLabel="No, keep"
        onConfirm={mockOnConfirm}
        onCancel={mockOnCancel}
      />
    );
    expect(screen.getByText("Yes, delete")).toBeInTheDocument();
    expect(screen.getByText("No, keep")).toBeInTheDocument();
  });
});
