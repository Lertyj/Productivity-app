import React from "react";
import style from "./Task.module.css";

export interface TagsSectionProps {
  tags: { title: string; color: string }[];
  dataTestid?: string;
  onEditTag?: (tag: { title: string; color: string }, index: number) => void;
  onDeleteTag?: (index: number) => void;
}

export const TagsSection: React.FC<TagsSectionProps> = ({
  tags,
  dataTestid,
  onEditTag,
  onDeleteTag,
}) => {
  if (!tags || tags.length === 0) return null;

  return (
    <div className={style.tagsSection} data-testid={dataTestid}>
      {tags.map((tag, index) => (
        <div key={index} className={style.tagContainer}>
          <button
            type="button"
            className={style.tagBadge}
            data-testid="tag-badge"
            style={{ backgroundColor: tag.color }}
            onClick={(e) => {
              e.stopPropagation();
              onEditTag?.(tag, index);
            }}
          >
            {tag.title}
          </button>
          <button
            type="button"
            className={style.tagRemove}
            data-testid="tag-remove-btn"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteTag?.(index);
            }}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
};
