import { createContext, useContext } from "react";

// The phone frame element. Sheets open inside it instead of covering the whole browser window.
export const FrameContext = createContext(null);
export const useFrame = () => useContext(FrameContext);

// The part between the top and bottom bars that scrolls. Infinite scroll watches it.
export const ScrollerContext = createContext(null);
export const useScroller = () => useContext(ScrollerContext);
