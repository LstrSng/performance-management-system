import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import { NoticeDraftForm } from "@/features/employee-files/components/notice-draft-form";

const EMPLOYEE = "00000000-0000-0000-0000-000000000027";
const onSave = vi.fn();

beforeEach(() => {
  onSave.mockReset().mockResolvedValue({ message: null, fieldErrors: {} });
});

async function fill() {
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox", { name: "Category" }), "conduct");
  await user.type(screen.getByRole("textbox", { name: "Subject" }), "Late arrival");
  await user.type(screen.getByRole("textbox", { name: "Notice" }), "You arrived late three times.");
  await user.type(screen.getByLabelText(/^Explanation Deadline/), "2026-12-12");
  return user;
}

describe("NoticeDraftForm", () => {
  it("saves a draft for the employee with the shared request shape", async () => {
    render(<NoticeDraftForm employeeId={EMPLOYEE} today="2026-12-05" onSave={onSave} />);
    const user = await fill();

    await user.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        employeeId: EMPLOYEE,
        category: "conduct",
        subject: "Late arrival",
        body: "You arrived late three times.",
        explanationDeadline: "2026-12-12",
        incidentDate: null,
        incidentReference: null,
      }),
    );
  });

  it("names every missing field and sends nothing", async () => {
    render(<NoticeDraftForm employeeId={EMPLOYEE} today="2026-12-05" onSave={onSave} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findAllByText("This field is required.")).toHaveLength(3);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("refuses a deadline before today", async () => {
    render(<NoticeDraftForm employeeId={EMPLOYEE} today="2026-12-05" onSave={onSave} />);
    const user = await fill();
    await user.clear(screen.getByLabelText(/^Explanation Deadline/));
    await user.type(screen.getByLabelText(/^Explanation Deadline/), "2026-12-04");

    await user.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findByText("The deadline cannot be before today.")).toBeVisible();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("puts a field error of the API under its field and the rest at the top", async () => {
    onSave.mockResolvedValue({ message: "Choose an active employee of your company.", fieldErrors: { subject: "Too long." } });
    render(<NoticeDraftForm employeeId={EMPLOYEE} today="2026-12-05" onSave={onSave} />);
    const user = await fill();

    await user.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findByText("Choose an active employee of your company.")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Subject" })).toHaveAccessibleDescription("Too long.");
  });

  it("says with a toast that a new notice is saved, and says nothing for a refusal", async () => {
    const success = vi.spyOn(toast, "success");
    render(<NoticeDraftForm employeeId={EMPLOYEE} today="2026-12-05" onSave={onSave} />);
    onSave.mockResolvedValueOnce({ message: "This notice changed. Reload the page.", fieldErrors: {} });
    const user = await fill();

    await user.click(screen.getByRole("button", { name: "Save Draft" }));
    await screen.findByText("This notice changed. Reload the page.");
    expect(success).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Save Draft" }));
    await waitFor(() =>
      expect(success).toHaveBeenCalledWith("Successfully Saved!", expect.objectContaining({ description: "The notice has been successfully saved as a draft." })),
    );
  });

  it("says with a toast that a changed draft is updated", async () => {
    const success = vi.spyOn(toast, "success");
    render(
      <NoticeDraftForm
        employeeId={EMPLOYEE}
        today="2026-12-05"
        onSave={onSave}
        draft={{ category: "attendance", subject: "Old", body: "Old body", explanationDeadline: "2026-12-09", incidentDate: null, incidentReference: null }}
      />,
    );

    await userEvent.setup().click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() =>
      expect(success).toHaveBeenCalledWith("Successfully Updated!", expect.objectContaining({ description: "The notice draft has been successfully updated." })),
    );
  });

  it("starts from a saved draft when it edits one", () => {
    render(
      <NoticeDraftForm
        employeeId={EMPLOYEE}
        today="2026-12-05"
        onSave={onSave}
        draft={{ category: "attendance", subject: "Old", body: "Old body", explanationDeadline: "2026-12-09", incidentDate: null, incidentReference: "INC-1" }}
      />,
    );

    expect(screen.getByRole("textbox", { name: "Subject" })).toHaveValue("Old");
    expect(screen.getByRole("textbox", { name: "Incident Reference" })).toHaveValue("INC-1");
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeVisible();
  });
});
