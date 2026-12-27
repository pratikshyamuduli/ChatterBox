import { useLayoutEffect, useState } from "react";
import { Box } from "@mui/material";
import { Outlet, useLocation } from "react-router-dom";
import BottomBar from "./BottomBar.jsx";
import { ScrollerContext } from "./frameContext.js";
import TopBar from "./TopBar.jsx";

export default function MainLayout() {
  const [scroller, setScroller] = useState(null);
  const { pathname } = useLocation();

  // Every page starts at the top.
  // The braces matter: scrollTo returns a promise in new browsers, and React would treat it as clean-up code.
  useLayoutEffect(() => {
    scroller?.scrollTo(0, 0);
  }, [scroller, pathname]);

  return (
    <>
      <TopBar showBack={pathname.startsWith("/u/")} />
      <Box
        component="main"
        ref={setScroller}
        data-testid="scroller"
        sx={{ flex: 1, minHeight: 0, overflowX: "hidden", overflowY: "auto", overscrollBehavior: "contain", p: 2 }}
      >
        <ScrollerContext value={scroller}>
          <Outlet />
        </ScrollerContext>
      </Box>
      <BottomBar />
    </>
  );
}
