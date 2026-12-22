import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TagEditor } from "../TagEditor";

describe("TagEditor", () => {
  const mockOnSave = vi.fn();
  const mockOnDelete = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockOnSave.mockReset();
    mockOnDelete.mockReset();
    mockOnCancel.mockReset();
  });

  it("renders tag editor with tag title and color", () => {
    render(
      <TagEditor
        tag={{ title: "Important", color: "#FF6B6B" }}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
        onCancel={mockOnCancel}
      />
    );
    expect(screen.getByTestId("tag-editor-dialog")).toBeInTheDocument();
    const input = screen.getByTestId("tag-editor-title-input");
    expect(input).toHaveValue("Important");
  });

  it("shows color palette with HEX colors", () => {
    render(
      <TagEditor
        tag={{ title: "Test", color: "#FF6B6B" }}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
        onCancel={mockOnCancel}
      />
    );
    // Check that at least one color swatch exists
    const swatches = screen.getAllByTestId(/^color-swatch-/);
    expect(swatches.length).toBeGreaterThan(0);
  });

  it("all color swatches are valid HEX colors", () => {
    render(
      <TagEditor
        tag={{ title: "Test", color: "#FF6B6B" }}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
        onCancel={mockOnCancel}
      />
    );
    const swatches = screen.getAllByTestId(/^color-swatch-/);
    swatches.forEach((swatch) => {
      const testId = swatch.getAttribute("data-testid") || "";
      const hex = testId.replace("color-swatch-", "");
      // Verify HEX format #RRGGBB
      expect(hex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    });
  });

  it("calls onSave with updated tag when save is clicked", () => {
    render(
      <TagEditor
        tag={{ title: "Old", color: "#FF6B6B" }}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
        onCancel={mockOnCancel}
      />
    );
    const input = screen.getByTestId("tag-editor-title-input");
    fireEvent.change(input, { target: { value: "New Name" } });
    fireEvent.click(screen.getByTestId("color-swatch-#4A90E2"));
    fireEvent.click(screen.getByText("Сохранить"));
    expect(mockOnSave).toHaveBeenCalledWith({
      title: "New Name",
      color: "#4A90E2",
    });
  });

  it("calls onDelete when delete button is clicked", () => {
    render(
      <TagEditor
        tag={{ title: "Test", color: "#FF6B6B" }}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
        onCancel={mockOnCancel}
      />
    );
    fireEvent.click(screen.getByText("Удалить"));
    expect(mockOnDelete).toHaveBeenCalled();
  });

  it("calls onCancel when cancel button is clicked", () => {
    render(
      <TagEditor
        tag={{ title: "Test", color: "#FF6B6B" }}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
        onCancel={mockOnCancel}
      />
    );
    fireEvent.click(screen.getByText("Отмена"));
    expect(mockOnCancel).toHaveBeenCalled();
  });

  it("trims tag title on save", () => {
    render(
      <TagEditor
        tag={{ title: "Test", color: "#FF6B6B" }}
        onSave={mockOnSave}
        onDelete={mockOnDelete}
        onCancel={mockOnCancel}
      />
    );
    const input = screen.getByTestId("tag-editor-title-input");
    fireEvent.change(input, { target: { value: "  Trimmed  " } });
    fireEvent.click(screen.getByText("Сохранить"));
    expect(mockOnSave).toHaveBeenCalledWith({
      title: "Trimmed",
      color: "#FF6B6B",
    });
  });
});
