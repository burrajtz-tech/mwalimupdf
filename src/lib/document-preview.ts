export const PREVIEW_CONTENT_PAGES = 2;

/** Locked previews contain content pages only; unlocked documents contain everything. */
export function visibleContentPages<T>(pages: T[], locked: boolean) {
  return locked ? pages.slice(0, PREVIEW_CONTENT_PAGES) : pages;
}

export function showDocumentCover(locked: boolean) {
  return !locked;
}
