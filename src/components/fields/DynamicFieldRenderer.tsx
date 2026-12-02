import { FunctionalComponent } from "preact";
import { LayoutField } from "../../layouts/types.ts";
import { CardOptions } from "../../types.ts";
import { getNestedValue, setNestedValue } from "../../utils/nested-path.ts";
import { Field } from "./Field.tsx";

export interface DynamicFieldRendererProps {
  fields: LayoutField[];
  options: CardOptions;
  setOptions: (fn: (prev: CardOptions) => CardOptions) => void;
}

export const DynamicFieldRenderer: FunctionalComponent<DynamicFieldRendererProps> = ({
  fields,
  options,
  setOptions,
}) => {
  if (!fields || fields.length === 0) return null;

  const visibleFields = fields.filter((f) => (f.visibleIf ? f.visibleIf(options) : true));

  if (visibleFields.length === 0) return null;

  const renderField = (field: LayoutField) => (
    <Field
      key={field.key}
      field={field}
      value={getNestedValue(options, field.key)}
      onChange={(val) => setOptions((prev) => setNestedValue(prev, field.key, val))}
    />
  );

  // Keep consecutive fields that share a `group` inside one collapsible section.
  const groupedSections: { groupName: string | null; items: LayoutField[] }[] = [];

  for (const field of visibleFields) {
    const groupName = field.group || null;
    const lastSection = groupedSections[groupedSections.length - 1];

    if (lastSection && lastSection.groupName === groupName) {
      lastSection.items.push(field);
    } else {
      groupedSections.push({ groupName, items: [field] });
    }
  }

  return (
    <div class="flex flex-col gap-3.5 w-full">
      {groupedSections.map((section, idx) => {
        if (!section.groupName) {
          return (
            <div key={`ungrouped-${idx}`} class="flex flex-col gap-3.5 w-full">
              {section.items.map(renderField)}
            </div>
          );
        }

        return (
          <details
            key={`group-${section.groupName}-${idx}`}
            class="collapse collapse-arrow bg-base-200/50 border border-base-300 rounded-xl"
            open
          >
            <summary class="collapse-title text-xs font-bold flex items-center gap-2 min-h-0 py-2.5 px-3.5 cursor-pointer select-none">
              <span>{section.groupName}</span>
            </summary>
            <div class="collapse-content px-3.5 pb-3.5 pt-1 flex flex-col gap-3.5">
              {section.items.map(renderField)}
            </div>
          </details>
        );
      })}
    </div>
  );
};
