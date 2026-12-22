import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TagsSection } from "../TagsSection";

describe("TagsSection", () => {
  const mockOnEditTag = vi.fn();
  const mockOnDeleteTag = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockOnEditTag.mockReset();
    mockOnDeleteTag.mockReset();
  });

  it("renders nothing when no tags", () => {
    render(
      <TagsSection
        tags={[]}
        onEditTag={mockOnEditTag}
        onDeleteTag={mockOnDeleteTag}
      />
    );
    expect(screen.queryByTestId("tag-badge")).not.toBeInTheDocument();
  });

  it("renders color-coded tag badges", () => {
    const tags = [
      { title: "Important", color: "#FF6B6B" },
      { title: "Personal", color: "#4ECDC4" },
    ];
    render(
      <TagsSection
        tags={tags}
        onEditTag={mockOnEditTag}
        onDeleteTag={mockOnDeleteTag}
      />
    );
    expect(screen.getAllByTestId("tag-badge")).toHaveLength(2);
    expect(screen.getByText("Important")).toBeInTheDocument();
    expect(screen.getByText("Personal")).toBeInTheDocument();
  });

  it("applies HEX color background to tag badge", () => {
    render(
      <TagsSection
        tags={[{ title: "Important", color: "#FF6B6B" }]}
        onEditTag={mockOnEditTag}
        onDeleteTag={mockOnDeleteTag}
      />
    );
    const badge = screen.getByTestId("tag-badge");
    expect(badge).toHaveStyle(`background-color: #FF6B6B`);
  });

  it("calls onEditTag when tag badge is clicked", () => {
    render(
      <TagsSection
        tags={[{ title: "Important", color: "#FF6B6B" }]}
        onEditTag={mockOnEditTag}
        onDeleteTag={mockOnDeleteTag}
      />
    );
    fireEvent.click(screen.getByTestId("tag-badge"));
    expect(mockOnEditTag).toHaveBeenCalledWith(
      { title: "Important", color: "#FF6B6B" },
      0
    );
  });

  it("calls onDeleteTag when remove button is clicked", () => {
    render(
      <TagsSection
        tags={[{ title: "Important", color: "#FF6B6B" }]}
        onEditTag={mockOnEditTag}
        onDeleteTag={mockOnDeleteTag}
      />
    );
    fireEvent.click(screen.getByTestId("tag-remove-btn"));
    expect(mockOnDeleteTag).toHaveBeenCalledWith(0);
  });

  it("tag remove button click does not trigger tag edit", () => {
    render(
      <TagsSection
        tags={[{ title: "Important", color: "#FF6B6B" }]}
        onEditTag={mockOnEditTag}
        onDeleteTag={mockOnDeleteTag}
      />
    );
    fireEvent.click(screen.getByTestId("tag-remove-btn"));
    expect(mockOnEditTag).not.toHaveBeenCalled();
  });
});
