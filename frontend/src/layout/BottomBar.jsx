import { Badge, Box, ButtonBase, Stack, Typography } from "@mui/material";
import ChatIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import FeedIcon from "@mui/icons-material/HomeOutlined";
import ProfileIcon from "@mui/icons-material/PersonOutlineRounded";
import { motion } from "motion/react";
import { Link, useLocation } from "react-router-dom";
import { useChat } from "../context/ChatContext.jsx";

const TABS = [
  { to: "/", label: "Feed", Icon: FeedIcon },
  { to: "/chat", label: "Chat", Icon: ChatIcon },
  { to: "/profile", label: "Profile", Icon: ProfileIcon },
];

export default function BottomBar() {
  const { pathname } = useLocation();
  const { unreadTotal } = useChat();
  // Other people's profiles are opened from the feed, so Feed stays active there.
  const active = TABS.find((tab) => tab.to === pathname)?.to ?? "/";

  return (
    <Stack
      component="nav"
      aria-label="Main"
      direction="row"
      sx={{
        flexShrink: 0,
        borderTop: 1,
        borderColor: "divider",
        bgcolor: "background.paper",
        pb: "env(safe-area-inset-bottom)",
      }}
    >
      {TABS.map(({ to, label, Icon }) => {
        const isActive = to === active;
        const unread = to === "/chat" ? unreadTotal : 0;
        return (
          <ButtonBase
            key={to}
            component={Link}
            to={to}
            aria-label={unread ? `${label}, ${unread} unread` : undefined}
            aria-current={isActive ? "page" : undefined}
            sx={{ flex: 1, flexDirection: "column", gap: 0.25, height: 64 }}
          >
            <Box sx={{ position: "relative", display: "grid", placeItems: "center", width: 56, height: 30 }}>
              {isActive && (
                // The same layoutId on every tab makes Motion glide one marker between them.
                <Box
                  component={motion.span}
                  layoutId="tab-marker"
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  style={{ borderRadius: 15 }}
                  sx={{ position: "absolute", inset: 0, bgcolor: "primary.main" }}
                />
              )}
              <Badge
                badgeContent={unread}
                max={99}
                sx={{ "& .MuiBadge-badge": { bgcolor: "text.primary", color: "background.default", border: 2, borderColor: "background.paper", height: 22, minWidth: 22, borderRadius: 11, fontWeight: 700 } }}
              >
                <Icon sx={{ position: "relative", color: isActive ? "primary.contrastText" : "text.secondary" }} />
              </Badge>
            </Box>
            <Typography
              variant="caption"
              sx={{ fontWeight: isActive ? 700 : 500, color: isActive ? "text.primary" : "text.secondary" }}
            >
              {label}
            </Typography>
          </ButtonBase>
        );
      })}
    </Stack>
  );
}
