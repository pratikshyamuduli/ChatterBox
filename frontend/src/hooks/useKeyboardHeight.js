import { useEffect } from "react";

// iPhones draw the keyboard over the page instead of making the page smaller, which would hide the
// message box. visualViewport tells us the part that is really visible, and the frame uses that height.
export function useKeyboardHeight() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    const update = () => {
      if (viewport.scale !== 1) return; // zoomed in with two fingers, not a keyboard
      const isCovered = window.innerHeight - viewport.height > 80;
      if (isCovered) {
        root.style.setProperty("--visible-height", `${viewport.height}px`);
        window.scrollTo(0, 0); // undo the jump Safari makes to show the text box
      } else root.style.removeProperty("--visible-height");
    };
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
}
