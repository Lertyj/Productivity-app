import React from "react";
import style from "./Task.module.css";

export interface TagEditorProps {
  tag: { title: string; color: string };
  onSave: (tag: { title: string; color: string }) => void;
  onDelete: () => void;
  onCancel: () => void;
}

const TAG_COLORS = [
  "#FFD93D",
  "#FF9F43",
  "#FF6B6B",
  "#B366FF",
  "#4A90E2",
  "#3BAF58",
  "#FF6B9D",
  "#4ECDC4",
  "#2D3436",
  "#FFB74D",
];

export const TagEditor: React.FC<TagEditorProps> = ({
  tag,
  onSave,
  onDelete,
  onCancel,
}) => {
  const [title, setTitle] = React.useState(tag.title);
  const [color, setColor] = React.useState(tag.color);

  const handleSave = () => {
    onSave({ title: title.trim(), color });
  };

  return (
    <div className={style.tagEditorOverlay} onClick={onCancel} data-testid="tag-editor-overlay">
      <div className={style.tagEditor} onClick={(e) => e.stopPropagation()} data-testid="tag-editor-dialog">
        <h3 className={style.tagEditorTitle}>Редактировать тег</h3>
        <div className={style.tagEditorBody}>
          <div className={style.formGroup}>
            <label className={style.formLabel}>Название</label>
            <input
              className={style.formInput}
              data-testid="tag-editor-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>
          <div className={style.formGroup}>
            <label className={style.formLabel}>Цвет</label>
            <div className={style.colorPalette}>
              {TAG_COLORS.map((c) => (
                <button
                  key={c}
                  className={`${style.colorSwatch} ${
                    color === c ? style.colorSwatchActive : ""
                  }`}
                  style={{ backgroundColor: c }}
                  data-testid={`color-swatch-${c}`}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
          </div>
          <div className={style.tagPreview}>
            <span
              className={style.tagPreviewBadge}
              style={{ backgroundColor: color }}
            >
              {title.trim() || tag.title}
            </span>
          </div>
        </div>
        <div className={style.tagEditorActions}>
          <button
            className={style.btnCancel}
            onClick={onCancel}
          >
            Отмена
          </button>
          <button
            className={style.btnDeleteTag}
            onClick={onDelete}
          >
            Удалить
          </button>
          <button
            className={style.btnSaveTag}
            onClick={handleSave}
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
};
