import { describe, expect, it } from "vitest";

import { buttonVariants } from "@/components/ui/button";

describe("buttonVariants, as a link uses it", () => {
  // Both classes in one list: the order of the stylesheet decided, and the border of an
  // outline link (Edit Draft) was not drawn.
  it("keeps the border of the outline variant, and not the transparent one of the base", () => {
    const classes = buttonVariants({ variant: "outline", className: "min-h-pms-touch" }).split(" ");

    expect(classes).toContain("border-border");
    expect(classes).not.toContain("border-transparent");
    expect(classes).toContain("min-h-pms-touch");
  });

  it("keeps the transparent border of a variant that draws none", () => {
    expect(buttonVariants({ variant: "ghost" }).split(" ")).toContain("border-transparent");
  });
});
