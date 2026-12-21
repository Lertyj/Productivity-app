import React from "react";
import style from "./Task.module.css";
import { ConfirmDialog } from "./ConfirmDialog";

export interface DescriptionSectionProps {
  description?: string;
  onSave?: (description: string) => void;
  onDelete?: () => void;
  onCancel?: () => void;
  isEditing?: boolean;
  dataTestid?: string;
}

export const DescriptionSection: React.FC<DescriptionSectionProps> = ({
  description,
  onSave,
  onDelete,
  onCancel,
  isEditing = false,
  dataTestid,
}) => {
  const [text, setText] = React.useState(description || "");
  const [editMode, setEditMode] = React.useState(isEditing);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);

  if (editMode) {
    return (
      <div className={style.descriptionEditor} data-testid="description-editor">
        <textarea
          className={style.descriptionTextarea}
          data-testid="description-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
        />
        <div className={style.descriptionActions}>
          <button
            className={style.btnCancel}
            data-testid="desc-cancel-btn"
            onClick={() => {
              setText(description || "");
              setEditMode(false);
              onCancel?.();
            }}
          >
            Отмена
          </button>
          <button
            className={style.btnSave}
            data-testid="desc-save-btn"
            onClick={() => {
              onSave?.(text);
              setEditMode(false);
            }}
          >
            Сохранить
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={style.descriptionSection} data-testid={dataTestid}>
      {description ? (
        <>
          <div className={style.descriptionContent}>{description}</div>
          <div className={style.descriptionActions}>
            <button
              className={style.btnEdit}
              data-testid="desc-edit-btn"
              onClick={() => setEditMode(true)}
            >
              Редактировать
            </button>
            <button
              className={style.btnDeleteDesc}
              data-testid="desc-delete-btn"
              onClick={() => setShowDeleteConfirm(true)}
            >
              Удалить
            </button>
          </div>
        </>
      ) : (
        <button
          className={style.btnAddDesc}
          data-testid="desc-add-btn"
          onClick={() => setEditMode(true)}
        >
          Добавить описание
        </button>
      )}

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Удаление описания"
        message="Are you sure you want to delete the description?"
        confirmLabel="Yes"
        cancelLabel="No"
        onConfirm={() => {
          onDelete?.();
          setShowDeleteConfirm(false);
        }}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
};
