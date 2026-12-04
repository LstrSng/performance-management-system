import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import { JournalEntryForm } from "@/features/employee-files/components/journal-entry-form";

const EMPLOYEE = "00000000-0000-0000-0000-000000000027";
const onAdd = vi.fn();

beforeEach(() => {
  onAdd.mockReset().mockResolvedValue({ message: null, fieldErrors: {} });
});

describe("JournalEntryForm", () => {
  it("adds an entry for the employee with the shared request shape", async () => {
    const success = vi.spyOn(toast, "success");
    render(<JournalEntryForm employeeId={EMPLOYEE} today="2026-12-05" onAdd={onAdd} />);
    const user = userEvent.setup();

    await user.type(screen.getByRole("textbox", { name: "Type" }), "commendation");
    await user.type(screen.getByRole("textbox", { name: "Title" }), "Helped a teammate");
    await user.type(screen.getByRole("textbox", { name: "Description" }), "Stayed to fix the release.");
    await user.click(screen.getByRole("button", { name: "Add Entry" }));

    await waitFor(() =>
      expect(onAdd).toHaveBeenCalledWith({
        employeeId: EMPLOYEE,
        entryDate: "2026-12-05",
        entryType: "commendation",
        title: "Helped a teammate",
        description: "Stayed to fix the release.",
        cycleId: null,
      }),
    );
    await waitFor(() =>
      expect(success).toHaveBeenCalledWith("Successfully Added!", expect.objectContaining({ description: "The journal entry has been successfully added." })),
    );
  });

  it("says that an entry cannot be changed once added, and asks for every field", async () => {
    render(<JournalEntryForm employeeId={EMPLOYEE} today="2026-12-05" onAdd={onAdd} />);
    const user = userEvent.setup();

    expect(screen.getByText("An entry cannot be edited or deleted after you add it.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Add Entry" }));

    expect(await screen.findAllByText("This field is required.")).toHaveLength(3);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("shows the refusal of the API", async () => {
    onAdd.mockResolvedValue({ message: "Choose an employee of your company.", fieldErrors: {} });
    render(<JournalEntryForm employeeId={EMPLOYEE} today="2026-12-05" onAdd={onAdd} />);
    const user = userEvent.setup();

    await user.type(screen.getByRole("textbox", { name: "Type" }), "x");
    await user.type(screen.getByRole("textbox", { name: "Title" }), "x");
    await user.type(screen.getByRole("textbox", { name: "Description" }), "x");
    await user.click(screen.getByRole("button", { name: "Add Entry" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Choose an employee of your company.");
  });
});
