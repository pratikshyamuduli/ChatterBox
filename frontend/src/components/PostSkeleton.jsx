import { Card, Skeleton, Stack } from "@mui/material";

export default function PostSkeleton() {
  return (
    <Card data-testid="skeleton" sx={{ p: 2 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1.5 }}>
        <Skeleton variant="circular" width={40} height={40} />
        <Skeleton width="40%" />
      </Stack>
      <Skeleton />
      <Skeleton width="70%" />
      <Skeleton variant="rounded" height={120} sx={{ mt: 1.5 }} />
    </Card>
  );
}
