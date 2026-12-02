import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHeader } from "@/components/molecules/page-header";
import { DetailPageTemplate } from "@/components/templates/detail-page-template";
import { FormPageTemplate } from "@/components/templates/form-page-template";
import { ListingPageTemplate } from "@/components/templates/listing-page-template";

const root = join(__dirname, "../../src");
const pages = readdirSync(join(root, "app"), { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".tsx"));
const colors = readFileSync(join(root, "styles/colors.css"), "utf8");

describe("the space around a module", () => {
  it.each([
    ["listing", <ListingPageTemplate key="l" title="Title">Body</ListingPageTemplate>],
    ["detail", <DetailPageTemplate key="d" title="Title" backHref="/" backLabel="Back">Body</DetailPageTemplate>],
    ["form", <FormPageTemplate key="f" title="Title" actions={<button type="button">Save</button>}>Body</FormPageTemplate>],
  ])("is the page gutter on the %s template", (_name, element) => {
    const { container } = render(element);

    expect(container.firstElementChild).toHaveClass("px-pms-gutter");
    expect(container.firstElementChild).not.toHaveClass("px-3");
  });

  it("is followed by the sticky actions of a form", () => {
    const { container } = render(
      <FormPageTemplate title="Title" actions={<button type="button">Save</button>}>
        Body
      </FormPageTemplate>,
    );

    expect(container.querySelector('[data-slot="form-actions"]')).toHaveClass("-mx-pms-gutter", "px-pms-gutter");
  });

  it("is not written again with another value by any page", () => {
    const own = pages.filter((file) => /\bpx-3 p[ty]-6\b/.test(readFileSync(join(root, "app", file), "utf8")));

    expect(pages.length).toBeGreaterThan(10);
    expect(own).toEqual([]);
  });
});

describe("the subtitle of a module", () => {
  it("has one size and one color", () => {
    render(<PageHeader title="Reviews" description="View reviews." />);

    expect(screen.getByText("View reviews.")).toHaveClass("text-pms-table", "text-(color:--pms-subtitle)");
  });

  it("reads the Figma slate in light, and the muted text in dark", () => {
    const [light = "", dark = ""] = colors.split("\n.dark {");

    expect(light).toMatch(/--pms-subtitle:\s*#475569;/);
    expect(dark).toMatch(/--pms-subtitle:\s*var\(--muted-foreground\);/);
  });
});
