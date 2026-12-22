import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DatePicker } from "../DatePicker";

describe("DatePicker", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-21T10:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders 7 weekday headers when calendar is open", () => {
    const { getByTestId } = render(
      <DatePicker value={null} onChange={vi.fn()} />
    );
    fireEvent.click(getByTestId("calendar-toggle-btn"));
    const weekdayCells = screen.getAllByTestId("weekday-cell");
    expect(weekdayCells).toHaveLength(7);
  });

  it("displays weekday names Пн..Вс when calendar is open", () => {
    const { getByTestId } = render(
      <DatePicker value={null} onChange={vi.fn()} />
    );
    fireEvent.click(getByTestId("calendar-toggle-btn"));
    expect(screen.getByText("Пн")).toBeInTheDocument();
    expect(screen.getByText("Вт")).toBeInTheDocument();
    expect(screen.getByText("Ср")).toBeInTheDocument();
    expect(screen.getByText("Чт")).toBeInTheDocument();
    expect(screen.getByText("Пт")).toBeInTheDocument();
    expect(screen.getByText("Сб")).toBeInTheDocument();
    expect(screen.getByText("Вс")).toBeInTheDocument();
  });

  it("renders day cells in a grid container", () => {
    const { getByTestId } = render(
      <DatePicker value={null} onChange={vi.fn()} />
    );
    fireEvent.click(getByTestId("calendar-toggle-btn"));
    const grid = screen.getByTestId("calendar-grid");
    expect(grid).toBeInTheDocument();
    // Verify grid has children (day cells)
    expect(grid.children.length).toBeGreaterThan(0);
  });

  it("opens calendar on toggle button click", () => {
    const { getByTestId, queryByTestId } = render(
      <DatePicker value={null} onChange={vi.fn()} />
    );
    expect(queryByTestId("calendar-popover")).not.toBeInTheDocument();
    fireEvent.click(getByTestId("calendar-toggle-btn"));
    expect(screen.getByTestId("calendar-popover")).toBeVisible();
  });

  it("closes calendar on second toggle button click (toggle)", () => {
    const { getByTestId, queryByTestId } = render(
      <DatePicker value={null} onChange={vi.fn()} />
    );
    fireEvent.click(getByTestId("calendar-toggle-btn"));
    expect(screen.getByTestId("calendar-popover")).toBeVisible();
    fireEvent.click(getByTestId("calendar-toggle-btn"));
    expect(queryByTestId("calendar-popover")).not.toBeInTheDocument();
  });

  it("selects a day and calls onChange with YYYY-MM-DD", () => {
    const onChange = vi.fn();
    const { getByTestId } = render(
      <DatePicker value={null} onChange={onChange} />
    );
    fireEvent.click(getByTestId("calendar-toggle-btn"));
    fireEvent.click(screen.getByTestId("day-15"));
    expect(onChange).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });

  it("clears date when clear button is clicked", () => {
    const onChange = vi.fn();
    const { getByTestId } = render(
      <DatePicker value="2026-12-21" onChange={onChange} />
    );
    fireEvent.click(getByTestId("calendar-toggle-btn"));
    fireEvent.click(getByTestId("clear-date-btn"));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("shows selected day as highlighted when value matches", () => {
    const { getByTestId } = render(
      <DatePicker value="2026-12-15T12:00:00Z" onChange={vi.fn()} />
    );
    fireEvent.click(getByTestId("calendar-toggle-btn"));
    const day15 = screen.getByTestId("day-15");
    expect(day15.className).toContain("daySelected");
  });
});
