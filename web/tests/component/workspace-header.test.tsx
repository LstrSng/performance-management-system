import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { WorkspaceLayout } from "@/layouts/workspace-layout";

vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

afterEach(() => vi.useRealTimers());

function renderHeader() {
  const { container } = render(
    <WorkspaceLayout role="hr" accountName="Sam Reyes" firstName="Sam">
      <p>Page content</p>
    </WorkspaceLayout>,
  );
  const header = container.querySelector("header");
  if (!header) throw new Error("The workspace header is missing.");
  return header;
}

it("shows no department label and no date or time in the header", () => {
  vi.useFakeTimers();
  const header = renderHeader();
  act(() => vi.runOnlyPendingTimers());

  expect(within(header).queryByText(/Department/)).not.toBeInTheDocument();
  expect(header.querySelector("time")).toBeNull();
});

it("orders the header buttons as collapse, notifications, settings, account", () => {
  const header = renderHeader();

  expect(
    within(header)
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label")),
  ).toEqual([
    "Collapse sidebar",
    "Notifications",
    "Settings",
    "Account menu for Sam Reyes",
  ]);
});

it("opens the settings panel from the gear", async () => {
  const user = userEvent.setup();
  const header = renderHeader();

  await user.click(within(header).getByRole("button", { name: "Settings" }));

  const panel = await screen.findByRole("dialog", { name: "Settings" });
  expect(panel).toHaveTextContent("Settings will appear here once connected.");
});
