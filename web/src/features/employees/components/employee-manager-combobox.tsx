"use client";

import { useState } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { ChevronDownIcon, XIcon } from "lucide-react";

import { FormField } from "@/components/molecules/form-field";
import { Input } from "@/components/ui/input";
import {
  ChoiceLabel,
  managerDetails,
  useEmployeeChoices,
} from "@/features/employees/components/employee-assign-manager-dialog";
import { EMPLOYEE_CONTROL_CLASS } from "@/features/employees/components/employee-dialog-classes";
import type { EmployeeChoice } from "@/features/employees/services/assign-manager";

interface EmployeeManagerComboboxProps {
  /** The guid of the chosen manager, or "" when it is cleared. */
  onChange: (guid: string) => void;
  onBlur: () => void;
  error?: string;
  required?: boolean;
}

const ICON_BUTTON_CLASS =
  "flex size-8 items-center justify-center rounded-pms-control text-muted-foreground hover:text-foreground [&_svg]:size-4";

/**
 * The manager of Create Employee: a search over active employees of HR's company.
 * The backend assigns the manager from the effective date and checks the choice again.
 */
export function EmployeeManagerCombobox({ onChange, onBlur, error, required }: EmployeeManagerComboboxProps) {
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<EmployeeChoice | null>(null);
  const found = useEmployeeChoices(search, true);
  // The chosen manager stays an item, so its name shows when the search no longer lists it.
  const items = chosen && !found.some((choice) => choice.guid === chosen.guid) ? [chosen, ...found] : found;

  return (
    <Combobox.Root
      items={items}
      value={chosen}
      filter={null}
      itemToStringLabel={(choice: EmployeeChoice) => choice.name}
      isItemEqualToValue={(item, value) => item.guid === value.guid}
      onValueChange={(next) => {
        setChosen(next);
        onChange(next?.guid ?? "");
        onBlur();
      }}
      onInputValueChange={(next, { reason }) => {
        if (reason !== "item-press") setSearch(next);
      }}
    >
      <FormField label="Manager" required={required} error={error}>
        {(controlProps) => (
          <Combobox.InputGroup className="relative">
            <Combobox.Input
              {...controlProps}
              placeholder="Search active employees…"
              render={<Input className={`pe-16 ${EMPLOYEE_CONTROL_CLASS}`} />}
            />
            <div className="absolute inset-y-0 end-1 flex items-center">
              <Combobox.Clear aria-label="Clear manager" className={ICON_BUTTON_CLASS}>
                <XIcon aria-hidden="true" />
              </Combobox.Clear>
              <Combobox.Trigger aria-label="Show managers" className={ICON_BUTTON_CLASS}>
                <ChevronDownIcon aria-hidden="true" />
              </Combobox.Trigger>
            </div>
          </Combobox.InputGroup>
        )}
      </FormField>
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4} className="z-50">
          <Combobox.Popup className="max-h-72 w-(--anchor-width) max-w-(--available-width) overflow-y-auto rounded-pms-card border border-border bg-popover text-popover-foreground shadow-md">
            <Combobox.Empty className="px-3 py-2 text-pms-label text-muted-foreground empty:hidden">
              No active employee matches.
            </Combobox.Empty>
            <Combobox.List className="divide-y divide-border">
              {(choice: EmployeeChoice) => (
                <Combobox.Item
                  key={choice.guid}
                  value={choice}
                  className="flex min-h-pms-touch cursor-pointer items-center px-3 py-2 outline-none data-highlighted:bg-muted"
                >
                  <ChoiceLabel name={choice.name} details={managerDetails(choice)} />
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
