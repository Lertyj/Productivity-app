import React from "react";
import style from "./Task.module.css";

export interface TimeInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, "0"));

export const TimeInput: React.FC<TimeInputProps> = ({
  value,
  onChange,
  placeholder = "Время",
}) => {
  const [hour, minute] = value ? value.split(":") : ["", ""];

  const handleHourChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const h = e.target.value;
    const m = minute || "00";
    onChange(`${h}:${m}`);
  };

  const handleMinuteChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const h = hour || "00";
    const m = e.target.value;
    onChange(`${h}:${m}`);
  };

  return (
    <div className={style.timeInputWrapper}>
      <div className={style.timePickerRow}>
        <select
          className={style.timeSelect}
          data-testid="time-hour-select"
          value={hour || ""}
          onChange={handleHourChange}
        >
          <option value="">--</option>
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span className={style.timeSeparator}>:</span>
        <select
          className={style.timeSelect}
          data-testid="time-minute-select"
          value={minute || ""}
          onChange={handleMinuteChange}
        >
          <option value="">--</option>
          {MINUTES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
