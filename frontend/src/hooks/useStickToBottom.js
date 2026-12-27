import { useCallback, useEffect, useRef, useState } from "react";

const NEAR_PX = 120;

// Keeps a conversation at its newest message, but only for someone who is already near the bottom.
// A person reading older messages is never pulled away.
export function useStickToBottom() {
  const [box, setBox] = useState(null); // the part that scrolls
  const [content, setContent] = useState(null); // everything inside it
  const isNear = useRef(true);
  const [isAway, setIsAway] = useState(false);

  const scrollToBottom = useCallback(() => {
    isNear.current = true;
    if (box) box.scrollTop = box.scrollHeight;
  }, [box]);

  useEffect(() => {
    if (!box || !content) return;
    const onScroll = () => {
      isNear.current = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_PX;
      setIsAway(!isNear.current);
    };
    // Fires for new messages, loaded images, typing dots, and when the keyboard shrinks the box.
    const observer = new ResizeObserver(() => isNear.current && scrollToBottom());
    observer.observe(box);
    observer.observe(content);
    box.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      box.removeEventListener("scroll", onScroll);
    };
  }, [box, content, scrollToBottom]);

  return { setBox, setContent, scrollToBottom, isAway };
}
