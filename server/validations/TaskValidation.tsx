import { body } from "express-validator";

const tagColorRegex = /^#([0-9A-Fa-f]{3}){1,2}$/;

export const createTaskValidation = [
  body("title", "Название задачи обязательно").isLength({ min: 1 }).isString().trim(),
  body("description", "Описание задачи должно быть строкой").optional().isString(),
  body("deadline", "Дедлайн должен быть валидной датой")
    .optional()
    .isISO8601()
    .toDate(),
  body("tags", "Теги должны быть массивом")
    .optional()
    .isArray({ min: 0 }),
  body("tags.*.title", "Название тега обязательно")
    .optional({ checkFalsy: true })
    .isLength({ min: 1 })
    .isString()
    .trim(),
  body("tags.*.color", "Цвет тега должен быть в формате HEX")
    .optional({ checkFalsy: true })
    .matches(tagColorRegex),
  body(
    "columnId",
    "ID колонки обязательно и должно быть валидным ObjectId"
  ).isMongoId(),
  body(
    "boardId",
    "ID доски обязательно и должно быть валидным ObjectId"
  ).isMongoId(),
  body("order", "Порядок задачи обязателен и должен быть числом").isInt({
    min: 0,
  }),
];

export const updateTaskValidation = [
  body("title", "Название задачи должно быть строкой")
    .optional()
    .isLength({ min: 1 })
    .isString()
    .trim(),
  body("description", "Описание задачи должно быть строкой")
    .optional()
    .isString(),
  body("deadline", "Дедлайн должен быть валидной датой")
    .optional()
    .isISO8601()
    .toDate(),
  body("tags", "Теги должны быть массивом")
    .optional()
    .isArray({ min: 0 }),
  body("tags.*.title", "Название тега обязательно")
    .optional({ checkFalsy: true })
    .isLength({ min: 1 })
    .isString()
    .trim(),
  body("tags.*.color", "Цвет тега должен быть в формате HEX")
    .optional({ checkFalsy: true })
    .matches(tagColorRegex),
  body("columnId", "ID колонки должно быть валидным ObjectId")
    .optional()
    .isMongoId(),
  body("order", "Порядок задачи должен быть числом")
    .optional()
    .isInt({ min: 0 }),
];
