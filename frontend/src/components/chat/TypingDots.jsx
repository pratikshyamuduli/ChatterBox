import { Box, Stack } from "@mui/material";
import { keyframes } from "@mui/material/styles";

const bounce = keyframes`
  0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
  30% { transform: translateY(-4px); opacity: 1; }
`;

export default function TypingDots({ username }) {
  return (
    <Stack
      component="li"
      direction="row"
      spacing={0.5}
      role="status"
      aria-label={`${username} is typing`}
      sx={{ alignSelf: "flex-start", mt: 1.25, px: 1.75, py: 1.75, borderRadius: "18px", borderTopLeftRadius: "6px", border: 1, borderColor: "divider", bgcolor: "background.paper" }}
    >
      {[0, 1, 2].map((n) => (
        <Box key={n} sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "text.secondary", animation: `${bounce} 1.2s ${n * 0.15}s infinite` }} />
      ))}
    </Stack>
  );
}
