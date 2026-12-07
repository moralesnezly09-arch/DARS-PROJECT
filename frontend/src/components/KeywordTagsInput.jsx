import { useMemo, useState } from "react";
import { CloseIcon, PlusIcon } from "./Icons";

function parseKeywords(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function KeywordTagsInput({
  id = "keywords-tag-input",
  label = "Keywords",
  value = "",
  onChange,
  placeholder = "Type a keyword and press Enter or Add",
}) {
  const [draft, setDraft] = useState("");
  const tags = useMemo(() => parseKeywords(value), [value]);

  const commitText = (rawText) => {
    const incoming = String(rawText || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (incoming.length === 0) {
      setDraft("");
      return;
    }

    const next = [...tags];
    incoming.forEach((word) => {
      const exists = next.some(
        (existing) => existing.toLowerCase() === word.toLowerCase()
      );
      if (!exists) {
        next.push(word);
      }
    });

    onChange(next.join(", "));
    setDraft("");
  };

  const removeTag = (indexToRemove) => {
    const next = tags.filter((_, idx) => idx !== indexToRemove);
    onChange(next.join(", "));
  };

  const handleChange = (event) => {
    const text = event.target.value;
    if (text.includes(",")) {
      const parts = text.split(",");
      const remainder = parts.pop() || "";
      const completed = parts.join(",");
      if (completed.trim()) {
        commitText(completed);
      }
      setDraft(remainder);
      return;
    }
    setDraft(text);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (draft.trim()) {
        commitText(draft);
      }
    }
  };

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>

      {tags.length > 0 && (
        <div className="keyword-tags-list" aria-label="Added keywords">
          {tags.map((tag, idx) => (
            <span className="keyword-tag-chip" key={`${tag}-${idx}`}>
              <span>{tag}</span>
              <button
                type="button"
                className="keyword-tag-remove"
                onClick={() => removeTag(idx)}
                aria-label={`Remove keyword ${tag}`}
                title={`Remove ${tag}`}
              >
                <CloseIcon size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="keyword-input-row">
        <input
          id={id}
          className="input"
          type="text"
          value={draft}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (draft.trim()) commitText(draft);
          }}
          placeholder={placeholder}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => commitText(draft)}
          disabled={!draft.trim()}
        >
          <PlusIcon size={15} />
          <span>Add</span>
        </button>
      </div>

      <p className="field-hint">
        Add one keyword at a time (press Enter, comma, or Add).
      </p>
    </div>
  );
}

export default KeywordTagsInput;
