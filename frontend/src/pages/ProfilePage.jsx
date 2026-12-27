import { useEffect, useState } from "react";
import { Button, Card, Skeleton, Stack, Typography } from "@mui/material";
import ChatIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import LogoutIcon from "@mui/icons-material/LogoutRounded";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api/client.js";
import Message from "../components/Message.jsx";
import PostList from "../components/PostList.jsx";
import UserAvatar from "../components/UserAvatar.jsx";
import { useAuth, useRequireLogin } from "../context/AuthContext.jsx";
import { usePosts } from "../hooks/usePosts.js";
import { countLabel } from "../utils/format.js";

function ProfileHeader({ profile, isMe, onLogout, onMessage }) {
  const joined = new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  return (
    <Card sx={{ p: 2, mb: 1.5 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        <UserAvatar username={profile.username} size={64} />
        <Stack sx={{ minWidth: 0 }}>
          <Typography variant="h2" component="h1" noWrap>{profile.username}</Typography>
          <Typography variant="body2" color="textSecondary">Joined {joined}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>{countLabel(profile.postCount, "post")}</Typography>
        </Stack>
      </Stack>
      {!isMe && (
        <Button fullWidth variant="contained" startIcon={<ChatIcon />} onClick={onMessage} sx={{ mt: 2 }}>
          Message
        </Button>
      )}
      {isMe && (
        <Button fullWidth variant="outlined" color="inherit" startIcon={<LogoutIcon />} onClick={onLogout} sx={{ mt: 2, borderColor: "divider" }}>
          Log out
        </Button>
      )}
    </Card>
  );
}

export default function ProfilePage({ userId }) {
  const { user, logout } = useAuth();
  const requireLogin = useRequireLogin();
  const navigate = useNavigate();
  const isMe = user?._id === userId;
  const list = usePosts(`/users/${userId}/posts`);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api
      .get(`/users/${userId}`, { signal: controller.signal })
      .then(({ data }) => setProfile(data.user))
      .catch((err) => !controller.signal.aborted && setError(getErrorMessage(err)));
    return () => controller.abort();
  }, [userId, attempt]);

  function retry() {
    setAttempt((n) => n + 1);
    list.retry();
  }

  if (error) return <Message title="Couldn't open this profile" text={error} actionLabel="Try again" onAction={retry} />;
  return (
    <>
      {profile ? (
        <ProfileHeader profile={profile} isMe={isMe} onLogout={logout} onMessage={() => requireLogin() && navigate(`/chat/${userId}`)} />
      ) : (
        <Skeleton variant="rounded" height={98} sx={{ mb: 1.5, borderRadius: "16px" }} />
      )}
      <PostList
        list={list}
        emptyTitle="No posts yet"
        emptyText={isMe ? "Your posts will show up here." : "Check back later."}
      />
    </>
  );
}
