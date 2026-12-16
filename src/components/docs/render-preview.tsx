import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ComponentProps } from "react";
import { DocumentView } from "./DocumentView";

declare global {
  interface Window {
    renderPreview: (props: Omit<ComponentProps<typeof DocumentView>, "locked">) => Promise<void>;
  }
}

// This entry runs in a network-isolated server browser. All teacher-supplied
// strings enter React as data, never as executable markup.
window.renderPreview = async (props) => {
  const root = createRoot(document.getElementById("document")!);
  flushSync(() => root.render(<DocumentView {...props} locked />));
  await document.fonts.ready;
};
