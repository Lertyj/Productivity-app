import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TimeInput } from "../TimeInput";

describe("TimeInput", () => {
  it("renders hour select with 00-23 options", () => {
    render(<TimeInput value="" onChange={vi.fn()} />);
    const hourSelect = screen.getByTestId("time-hour-select");
    expect(hourSelect).toBeInTheDocument();
    expect(hourSelect).toHaveValue("");
    // Check that the select has 24 options (-- + 00-23)
    const options = hourSelect.querySelectorAll("option");
    expect(options.length).toBe(25);
  });

  it("renders minute select with 00-59 options", () => {
    render(<TimeInput value="" onChange={vi.fn()} />);
    const minuteSelect = screen.getByTestId("time-minute-select");
    expect(minuteSelect).toBeInTheDocument();
    const options = minuteSelect.querySelectorAll("option");
    expect(options.length).toBe(61);
  });

  it("shows -- as placeholder when empty", () => {
    render(<TimeInput value="" onChange={vi.fn()} />);
    const hourSelect = screen.getByTestId("time-hour-select");
    const minuteSelect = screen.getByTestId("time-minute-select");
    expect(hourSelect).toHaveValue("");
    expect(minuteSelect).toHaveValue("");
  });

  it("calls onChange with HH:mm when hour is selected", () => {
    const onChange = vi.fn();
    render(<TimeInput value="" onChange={onChange} />);
    const hourSelect = screen.getByTestId("time-hour-select");
    fireEvent.change(hourSelect, { target: { value: "14" } });
    expect(onChange).toHaveBeenCalledWith("14:00");
  });

  it("calls onChange with HH:mm when minute is selected", () => {
    const onChange = vi.fn();
    render(<TimeInput value="14:" onChange={onChange} />);
    const minuteSelect = screen.getByTestId("time-minute-select");
    fireEvent.change(minuteSelect, { target: { value: "30" } });
    expect(onChange).toHaveBeenCalledWith("14:30");
  });

  it("preserves existing hour when minute changes", () => {
    const onChange = vi.fn();
    render(<TimeInput value="10:00" onChange={onChange} />);
    const minuteSelect = screen.getByTestId("time-minute-select");
    fireEvent.change(minuteSelect, { target: { value: "45" } });
    expect(onChange).toHaveBeenCalledWith("10:45");
  });
});
