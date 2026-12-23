import { body, query } from "express-validator";

export const createPomodoroSessionValidation = [
  body("durationMinutes", "Длительность должна быть положительным числом")
    .isInt({ min: 1 })
    .toInt(),
  body("completedAt", "Дата завершения обязательна").isISO8601().toDate(),
  body("mode", "Режим должен быть 'focus'").isIn(["focus"]),
  body("kind", "Тип должен быть 'work' или 'round'")
    .optional()
    .isIn(["work", "round"]),
  body("status", "Статус должен быть completed или aborted")
    .optional()
    .isIn(["completed", "aborted"]),
  body("roundId", "roundId должен быть ObjectId").optional().isMongoId(),
];

export const getPomodoroStatsValidation = [
  query("period", "Период должен быть day, week или month")
    .optional()
    .isIn(["day", "week", "month"]),
];
