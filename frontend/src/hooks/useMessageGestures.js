import { useEffect, useRef } from "react";

const DOUBLE_TAP_MS = 280;
const LONG_PRESS_MS = 450;
const MOVE_LIMIT_PX = 10;

// The menu opens while the finger is still down. Lifting it then counts as a click on whatever is
// there now, which would close the menu again. So that one click is stopped before anything sees it.
function ignoreClickAfterPress() {
  const stop = (event) => {
    event.stopPropagation();
    event.preventDefault();
  };
  const finish = () => {
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", finish);
    setTimeout(() => window.removeEventListener("click", stop, true), 100);
  };
  window.addEventListener("click", stop, true);
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", finish);
}

// One tap, double tap, and long press or right-click, without them getting in each other's way.
export function useMessageGestures({ onTap, onDoubleTap, onMenu }) {
  const tapTimer = useRef(null);
  const pressTimer = useRef(null);
  const start = useRef(null);

  useEffect(() => () => {
    clearTimeout(tapTimer.current);
    clearTimeout(pressTimer.current);
  }, []);

  const cancelPress = () => clearTimeout(pressTimer.current);

  return {
    onClick() {
      if (tapTimer.current) {
        clearTimeout(tapTimer.current);
        tapTimer.current = null;
        onDoubleTap();
        return;
      }
      // Wait a moment before acting on one tap, in case a second one follows.
      tapTimer.current = setTimeout(() => {
        tapTimer.current = null;
        onTap?.();
      }, DOUBLE_TAP_MS);
    },
    onPointerDown(event) {
      if (event.pointerType === "mouse") return; // a mouse has right-click
      start.current = { x: event.clientX, y: event.clientY };
      pressTimer.current = setTimeout(() => {
        start.current = null;
        ignoreClickAfterPress();
        onMenu();
      }, LONG_PRESS_MS);
    },
    onPointerMove(event) {
      const from = start.current;
      if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > MOVE_LIMIT_PX) cancelPress(); // scrolling
    },
    onPointerUp: cancelPress,
    onPointerCancel: cancelPress,
    onContextMenu(event) {
      event.preventDefault();
      // Some phones also send this during a long press. The timer above already takes care of those.
      if (event.nativeEvent.pointerType !== "touch") onMenu();
    },
    onKeyDown(event) {
      if (event.key === "Enter" && event.target === event.currentTarget) onMenu();
    },
  };
}
