import { useSyncExternalStore } from "react";

function subscribe(onChange) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

// False while the browser tab is in the background, so messages are not marked as seen too early.
export const usePageVisible = () => useSyncExternalStore(subscribe, () => document.visibilityState === "visible");
