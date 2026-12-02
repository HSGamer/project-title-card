import { FunctionalComponent } from "preact";
import { useRef } from "preact/hooks";
import { IconPhoto, IconUpload, IconX } from "@tabler/icons-preact";
import { LayoutField } from "../../layouts/types.ts";

export interface FieldProps {
  field: LayoutField;
  value: any;
  onChange: (val: any) => void;
}

/** Shared label row: bold label on the left, help text and actions on the right. */
function fieldHeader(field: LayoutField, opts: { mono?: boolean; left?: any; right?: any } = {}) {
  return (
    <div class="flex justify-between items-center min-h-[22px]">
      <div class="flex items-center gap-1.5">
        <span class="text-xs font-semibold text-base-content">{field.label}</span>
        {opts.left}
      </div>
      <div class="flex items-center gap-1">
        {field.description && (
          <span
            class={`${opts.mono ? "text-[11px] font-mono" : "text-[10px]"} text-base-content/60`}
          >
            {field.description}
          </span>
        )}
        {opts.right}
      </div>
    </div>
  );
}

/**
 * Renders one declarative layout field. Only the widget body depends on
 * field.type; the label row, help text and chips are shared.
 */
export const Field: FunctionalComponent<FieldProps> = ({ field, value, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (field.type === "boolean") {
    return (
      <div class="flex items-center justify-between p-2 rounded-lg bg-base-200/60 border border-base-300">
        <div class="flex flex-col">
          <span class="text-xs font-semibold text-base-content">{field.label}</span>
          {field.description && (
            <span class="text-[10px] text-base-content/60 leading-tight">{field.description}</span>
          )}
        </div>
        <input
          type="checkbox"
          class="toggle toggle-primary toggle-sm"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.currentTarget.checked)}
        />
      </div>
    );
  }

  if (field.type === "slider") {
    const num = typeof value === "number" ? value : field.min;
    const unit = field.unit ?? "px";
    const step = field.step ?? 1;
    const clamp = (raw: string) => {
      const n = parseFloat(raw);
      if (n === num) return;
      onChange(isNaN(n) || n < field.min ? field.min : n > field.max ? field.max : n);
    };

    return (
      <div class="flex flex-col gap-1.5 w-full">
        <div class="flex justify-between items-center min-h-[26px]">
          <div class="flex flex-col">
            <span class="text-xs font-semibold text-base-content">{field.label}</span>
            {field.description && (
              <span class="text-[10px] text-base-content/60">{field.description}</span>
            )}
          </div>
          <div class="flex items-center gap-1">
            <input
              type="number"
              min={field.min}
              max={field.max}
              step={step}
              value={num}
              onInput={(e) => {
                const n = parseFloat(e.currentTarget.value);
                if (!isNaN(n)) onChange(n);
              }}
              onBlur={(e) => clamp(e.currentTarget.value)}
              class="input input-bordered input-xs w-16 text-right font-mono font-semibold text-xs px-1.5 py-0.5 rounded-md focus:input-primary"
              aria-label={`Manual value for ${field.label}`}
            />
            {unit && (
              <span class="text-[11px] font-mono text-base-content/60 select-none">{unit}</span>
            )}
          </div>
        </div>

        <div class="py-1">
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={step}
            value={num}
            onInput={(e) => onChange(Number(e.currentTarget.value))}
            class="range range-primary range-sm w-full cursor-pointer"
            aria-label={`${field.label}: ${num}${unit}`}
          />
        </div>

        {field.quickValues && field.quickValues.length > 0 && (
          <div class="flex flex-wrap items-center gap-1 pt-0.5">
            {field.quickValues.map((v) => (
              <button
                type="button"
                key={v}
                class={`px-2 py-0.5 rounded-md text-[11px] font-mono font-medium transition-colors ${
                  num === v
                    ? "bg-primary text-primary-content font-bold shadow-xs"
                    : "bg-base-200 hover:bg-base-300 text-base-content/80"
                }`}
                onClick={() => onChange(v)}
                aria-label={`Set ${field.label} to ${v}${unit}`}
              >
                {v}
                {unit}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Suggestions are the same chip row for text and textarea fields.
  const suggestions = "suggestions" in field ? field.suggestions : undefined;
  const suggestionsLabel = "suggestionsLabel" in field ? field.suggestionsLabel : undefined;

  return (
    <div class="flex flex-col gap-1.5 w-full">
      {field.type === "segmented" && fieldHeader(field)}
      {field.type === "select" && fieldHeader(field)}
      {field.type === "text" &&
        fieldHeader(field, {
          mono: true,
          left:
            typeof value === "string" && value.startsWith("data:") ? (
              <span class="badge badge-sm badge-neutral gap-1 text-[10px] py-0 px-1.5">
                <IconPhoto size={10} />
                Uploaded
              </span>
            ) : null,
          right:
            field.allowClear !== false && value ? (
              <button
                type="button"
                class="btn btn-xs btn-ghost text-error gap-0.5"
                onClick={() => onChange("")}
              >
                <IconX size={12} />
                Clear
              </button>
            ) : null,
        })}
      {field.type === "textarea" && fieldHeader(field, { mono: true })}
      {field.type === "color" && fieldHeader(field, { mono: true })}

      {field.type === "segmented" && (
        <div class="flex flex-wrap gap-1 p-1 bg-base-200/80 rounded-xl border border-base-300 w-full">
          {field.options.map((opt) => (
            <button
              type="button"
              key={String(opt.value)}
              onClick={() => onChange(opt.value)}
              class={`flex-1 min-w-[fit-content] py-1.5 px-2.5 rounded-lg text-xs font-medium transition-all text-center leading-tight whitespace-nowrap ${
                value === opt.value
                  ? "bg-primary text-primary-content font-bold shadow-xs"
                  : "text-base-content/70 hover:bg-base-300/80 hover:text-base-content"
              }`}
              title={opt.description ? `${opt.label} (${opt.description})` : opt.label}
            >
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      )}

      {field.type === "select" && (
        <select
          class="select select-bordered select-sm w-full font-medium text-xs"
          value={String(value)}
          onChange={(e) => {
            const selected = field.options.find(
              (opt) => String(opt.value) === e.currentTarget.value,
            );
            if (selected) onChange(selected.value);
          }}
        >
          {field.options.map((opt) => (
            <option key={String(opt.value)} value={String(opt.value)}>
              {opt.label} {opt.description ? `(${opt.description})` : ""}
            </option>
          ))}
        </select>
      )}

      {field.type === "text" && (
        <div class="flex flex-col sm:flex-row gap-1.5 w-full">
          <input
            type="text"
            class="input input-bordered input-sm flex-1 min-w-0 font-medium text-xs w-full"
            value={value || ""}
            placeholder={field.placeholder}
            onInput={(e) => onChange(e.currentTarget.value)}
          />
          {field.allowUpload && (
            <>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                class="hidden"
                onChange={(e) => {
                  const target = e.target as HTMLInputElement;
                  const file = target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === "string") {
                      onChange(reader.result);
                    }
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  };
                  reader.onerror = () => {
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  };
                  reader.readAsDataURL(file);
                }}
              />
              <button
                type="button"
                class="btn btn-sm btn-outline gap-1 text-xs w-full sm:w-auto flex-shrink-0"
                onClick={() => fileInputRef.current?.click()}
              >
                <IconUpload size={14} />
                Upload
              </button>
            </>
          )}
        </div>
      )}

      {field.type === "textarea" && (
        <textarea
          rows={field.rows ?? 3}
          class="textarea textarea-bordered textarea-sm w-full font-medium text-xs leading-relaxed min-h-[64px]"
          value={value || ""}
          placeholder={field.placeholder}
          onInput={(e) => onChange(e.currentTarget.value)}
        />
      )}

      {field.type === "color" && (
        <>
          <div class="flex items-center gap-2">
            <input
              type="color"
              class="w-9 h-9 sm:w-8 sm:h-8 rounded-lg p-0.5 cursor-pointer border border-base-300 bg-base-100 flex-shrink-0"
              value={value || field.fallback || "#ffffff"}
              onInput={(e) => onChange(e.currentTarget.value)}
            />
            <input
              type="text"
              class="input input-bordered input-sm flex-1 min-w-0 font-mono text-xs"
              value={value || field.fallback || "#ffffff"}
              onInput={(e) => onChange(e.currentTarget.value)}
            />
          </div>

          {field.swatches && field.swatches.length > 0 && (
            <div class="flex flex-wrap gap-1.5 pt-0.5">
              {field.swatches.map((color) => (
                <button
                  type="button"
                  key={color}
                  class="w-6 h-6 rounded-full border border-base-content/20 hover:scale-110 active:scale-95 transition-transform cursor-pointer flex-shrink-0 shadow-xs"
                  style={{ backgroundColor: color }}
                  onClick={() => onChange(color)}
                  aria-label={`Select color ${color}`}
                />
              ))}
            </div>
          )}
        </>
      )}

      {suggestions && suggestions.length > 0 && (
        <div class="flex flex-wrap items-center gap-1 pt-0.5">
          {suggestionsLabel && (
            <span class="text-[10px] text-base-content/60 font-medium">{suggestionsLabel}</span>
          )}
          {suggestions.map((chip) => (
            <button
              type="button"
              key={chip.label}
              class="px-2 py-0.5 rounded-md text-[10px] font-medium bg-base-200 hover:bg-base-300 text-base-content/80 transition-colors"
              onClick={() => onChange(chip.value)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
