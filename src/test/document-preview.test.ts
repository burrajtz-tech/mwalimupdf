import { describe, expect, it } from "vitest";
import { showDocumentCover, visibleContentPages } from "@/lib/document-preview";

describe("locked document preview", () => {
  it("shows exactly two content pages when more are available", () => {
    expect(visibleContentPages([1, 2, 3, 4], true)).toEqual([1, 2]);
  });

  it("does not show the cover while locked", () => {
    expect(showDocumentCover(true)).toBe(false);
  });

  it("restores the cover and every page after unlocking", () => {
    expect(showDocumentCover(false)).toBe(true);
    expect(visibleContentPages([1, 2, 3, 4], false)).toEqual([1, 2, 3, 4]);
  });
});
