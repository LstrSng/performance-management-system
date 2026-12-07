import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmationDialog } from "@/components/molecules/confirmation-dialog";
import { ReasonDialog } from "@/components/molecules/reason-dialog";
import { UnsavedChangesDialog } from "@/components/molecules/unsaved-changes-dialog";

const noop = () => {};

/** Every confirmation: a title and Close over a rule, the words, then a rule over the two buttons. */
function expectLayout(dialog: HTMLElement, title: string, words: string, buttons: string[]) {
  const head = dialog.querySelector('[data-slot="dialog-head"]') as HTMLElement;
  expect(head).toHaveClass("border-b");
  expect(within(head).getByText(title)).toBeTruthy();
  expect(within(head).getByRole("button", { name: "Close" })).toBeTruthy();
  expect(within(dialog).getByText(words)).toHaveClass("text-foreground");
  const footer = dialog.querySelector('[data-slot$="dialog-footer"]') as HTMLElement;
  expect(footer).toHaveClass("border-t", "bg-transparent");
  expect(within(footer).getAllByRole("button").map((button) => button.textContent)).toEqual(buttons);
}

describe("confirmation dialogs share one layout", () => {
  it("a confirmation", () => {
    render(<ConfirmationDialog open title="Publish this template?" description="It is frozen." confirmLabel="Publish" onClose={noop} onConfirm={noop} />);

    expectLayout(screen.getByRole("alertdialog"), "Publish this template?", "It is frozen.", ["Cancel", "Publish"]);
  });

  it("the leave dialog", () => {
    render(<UnsavedChangesDialog open onStay={noop} onLeave={noop} />);

    expectLayout(
      screen.getByRole("alertdialog"),
      "Leave without saving?",
      "This record hasn't been submitted. Discarding will remove all entered data.",
      ["Keep Editing", "Discard Changes"],
    );
  });

  it("a confirmation that asks for a reason", () => {
    render(<ReasonDialog open title="Cancel this cycle?" description="Say why." confirmLabel="Cancel Cycle" onClose={noop} onConfirm={noop} />);

    expectLayout(screen.getByRole("dialog"), "Cancel this cycle?", "Say why.", ["Cancel", "Cancel Cycle"]);
  });

  it("shows Discard Changes in solid red, and no other confirmation button", () => {
    const { unmount } = render(<UnsavedChangesDialog open onStay={noop} onLeave={noop} />);
    const discard = screen.getByRole("button", { name: "Discard Changes" });
    // The canvas color as the text keeps 4.5 to 1 on the red in both themes (DESIGN.md).
    expect(discard).toHaveClass("bg-destructive", "dark:bg-destructive", "text-background");
    expect(screen.getByRole("button", { name: "Keep Editing" })).not.toHaveClass("bg-destructive");
    unmount();

    render(<ConfirmationDialog open title="Publish?" description="Sure?" confirmLabel="Publish" onClose={noop} onConfirm={noop} />);
    expect(screen.getByRole("button", { name: "Publish" })).not.toHaveClass("bg-destructive");
  });

  it("closes a confirmation with the Close button, and confirms nothing", async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(<ConfirmationDialog open title="Submit?" description="Sure?" confirmLabel="Submit" onClose={onClose} onConfirm={onConfirm} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
