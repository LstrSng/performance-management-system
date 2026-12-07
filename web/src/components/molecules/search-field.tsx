import type { ComponentProps } from "react";
import { useId } from "react";
import { SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type SearchFieldProps = Pick<
  ComponentProps<"input">,
  | "id"
  | "name"
  | "placeholder"
  | "value"
  | "defaultValue"
  | "onChange"
  | "disabled"
> & {
  label: string;
};

export function SearchField({ id, label, ...inputProps }: SearchFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="relative min-w-0">
      <Label htmlFor={inputId} className="sr-only">
        {label}
      </Label>
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        {...inputProps}
        id={inputId}
        type="search"
        className="min-h-pms-touch rounded-pms-control bg-card ps-9"
      />
    </div>
  );
}
