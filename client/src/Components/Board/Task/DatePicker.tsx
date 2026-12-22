import React, { useState, useCallback, useEffect, useRef } from "react";
import style from "./Task.module.css";

export interface DatePickerProps {
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  dataTestid?: string;
}

const MONTHS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  placeholder = "Дата",
  dataTestid,
}) => {
  const [date, setDate] = useState(
    value ? new Date(value) : new Date()
  );
  const [showCalendar, setShowCalendar] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const year = date.getFullYear();
  const month = date.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const adjustedFirstDay = (firstDay + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days: (number | null)[] = [];
  for (let i = 0; i < adjustedFirstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const isSameDay = useCallback(
    (d: Date) => {
      if (!value) return false;
      const v = new Date(value);
      return (
        d.getDate() === v.getDate() &&
        d.getMonth() === v.getMonth() &&
        d.getFullYear() === v.getFullYear()
      );
    },
    [value]
  );

  const selectDay = useCallback(
    (day: number) => {
      const selected = new Date(year, month, day);
      onChange(selected.toISOString().split("T")[0]);
      setShowCalendar(false);
    },
    [year, month, onChange]
  );

  const prevMonth = useCallback(() => {
    setDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  }, []);

  const nextMonth = useCallback(() => {
    setDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  }, []);

  const clearDate = useCallback(() => {
    onChange(null);
    setShowCalendar(false);
  }, [onChange]);

  const toggleCalendar = useCallback(() => {
    setShowCalendar((prev) => !prev);
  }, []);

  const handleClickOutside = useCallback(
    (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowCalendar(false);
      }
    },
    []
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowCalendar(false);
      }
    },
    []
  );

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleClickOutside, handleKeyDown]);

  const formattedValue = value
    ? new Date(value).toLocaleDateString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "";

  return (
    <div className={style.datePickerWrapper} ref={containerRef} style={{ position: "relative" }} data-testid={dataTestid}>
      <div className={style.datePickerInputRow}>
        <input
          className={style.dateInput}
          type="text"
          value={formattedValue}
          onChange={toggleCalendar}
          readOnly
          placeholder={placeholder}
        />
        <button
          className={style.btnCalendarToggle}
          onClick={toggleCalendar}
          aria-label="Открыть календарь"
          data-testid="calendar-toggle-btn"
        >
          📅
        </button>
        {value && (
          <button
            className={style.btnClear}
            onClick={clearDate}
            title="Очистить дату"
            data-testid="clear-date-btn"
          >
            ✕
          </button>
        )}
      </div>
      {showCalendar && (
        <div className={style.datePickerCalendar} data-testid="calendar-popover">
          <div className={style.datePickerHeader}>
            <button
              className={style.btnNav}
              onClick={prevMonth}
              aria-label="Предыдущий месяц"
              data-testid="prev-month-btn"
            >
              ‹
            </button>
            <span className={style.monthYear}>
              {MONTHS[month]} {year}
            </span>
            <button
              className={style.btnNav}
              onClick={nextMonth}
              aria-label="Следующий месяц"
              data-testid="next-month-btn"
            >
              ›
            </button>
          </div>
          <div className={style.datePickerGrid} data-testid="calendar-grid">
            <div className={style.weekdayRow} data-testid="weekday-row">
              {WEEKDAYS.map((w) => (
                <div key={w} className={style.weekday} data-testid="weekday-cell">
                  {w}
                </div>
              ))}
            </div>
            {days.map((day, idx) => (
              <div
                key={idx}
                className={style.dayCell}
              >
                {day !== null ? (
                  <button
                    className={`${style.dayBtn} ${
                      isSameDay(new Date(year, month, day)) ? style.daySelected : ""
                    }`}
                    data-testid={`day-${day}`}
                    onClick={() => selectDay(day)}
                  >
                    {day}
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
