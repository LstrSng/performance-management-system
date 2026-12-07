"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface ListingTab<Value extends string> {
  value: Value;
  label: string;
  count?: number;
}

interface ListingTabsProps<Value extends string> {
  label: string;
  tabs: readonly ListingTab<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}

/** Tab strip with optional counts. Render the matching content outside. */
export function ListingTabs<Value extends string>({
  label,
  tabs,
  value,
  onChange,
}: ListingTabsProps<Value>) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => onChange(next as Value)}
      className="min-w-0 border-b border-border"
    >
      <TabsList
        variant="line"
        aria-label={label}
        className="max-w-full flex-wrap justify-start p-0 group-data-horizontal/tabs:h-auto"
      >
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            // The base trigger takes the height of the list. A wrapped list is two rows tall, so each tab takes its own.
            className="h-auto min-h-pms-touch flex-none px-3 after:bg-(--pms-tab-active-line) group-data-horizontal/tabs:after:-bottom-px data-active:text-(color:--pms-tab-active-text) dark:data-active:text-(color:--pms-tab-active-text)"
          >
            {/* The size sits apart from the color: the class merger would drop one of the two. */}
            <span className="text-pms-label">{tab.label}</span>
            {tab.count !== undefined && (
              <span className="rounded-pms-tag bg-muted px-1.5 text-pms-label tabular-nums">
                {tab.count}
              </span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
