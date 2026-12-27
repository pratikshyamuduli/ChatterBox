import { useEffect, useState } from "react";
import { Button, Card, Skeleton, Stack, Typography } from "@mui/material";
import ChatIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import EditIcon from "@mui/icons-material/EditOutlined";
import LogoutIcon from "@mui/icons-material/LogoutRounded";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api/client.js";
import Message from "../components/Message.jsx";
import EditProfileSheet from "../components/profile/EditProfileSheet.jsx";
import PostList from "../components/PostList.jsx";
import UserAvatar from "../components/UserAvatar.jsx";
import { useAuth, useRequireLogin } from "../context/AuthContext.jsx";
import { usePosts } from "../hooks/usePosts.js";
import { countLabel } from "../utils/format.js";

function ProfileHeader({ profile, isMe, onEdit, onLogout, onMessage }) {
  const joined = new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const { _id, username, name, headline, bio, postCount } = profile;
  return (
    <Card sx={{ p: 2, mb: 1.5 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        <UserAvatar userId={_id} username={username} size={72} />
        <Stack sx={{ minWidth: 0 }}>
          <Typography variant="h2" component="h1" sx={{ overflowWrap: "anywhere" }}>{name || username}</Typography>
          {name && <Typography variant="body2" color="textSecondary" noWrap>@{username}</Typography>}
          <Typography variant="body2" color="textSecondary">Joined {joined}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>{countLabel(postCount, "post")}</Typography>
        </Stack>
      </Stack>
      {headline && <Typography sx={{ mt: 1.5, fontWeight: 700, overflowWrap: "anywhere" }}>{headline}</Typography>}
      {bio && <Typography sx={{ mt: headline ? 0.5 : 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{bio}</Typography>}
      {!isMe && (
        <Button fullWidth variant="contained" startIcon={<ChatIcon />} onClick={onMessage} sx={{ mt: 2 }}>
          Message
        </Button>
      )}
      {isMe && (
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          <Button fullWidth variant="contained" startIcon={<EditIcon />} onClick={onEdit}>Edit profile</Button>
          <Button fullWidth variant="outlined" color="inherit" startIcon={<LogoutIcon />} onClick={onLogout} sx={{ borderColor: "divider" }}>Log out</Button>
        </Stack>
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
  const [isEditing, setIsEditing] = useState(false);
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

  function handleSaved({ name, headline, bio }) {
    setProfile((old) => ({ ...old, name, headline, bio }));
    setIsEditing(false);
  }

  function retry() {
    setAttempt((n) => n + 1);
    list.retry();
  }

  if (error) return <Message title="Couldn't open this profile" text={error} actionLabel="Try again" onAction={retry} />;
  return (
    <>
      {profile ? (
        <ProfileHeader profile={profile} isMe={isMe} onEdit={() => setIsEditing(true)} onLogout={logout} onMessage={() => requireLogin() && navigate(`/chat/${userId}`)} />
      ) : (
        <Skeleton variant="rounded" height={98} sx={{ mb: 1.5, borderRadius: "16px" }} />
      )}
      <PostList
        list={list}
        emptyTitle="No posts yet"
        emptyText={isMe ? "Your posts will show up here." : "Check back later."}
      />
      {isMe && <EditProfileSheet open={isEditing} onClose={() => setIsEditing(false)} onSaved={handleSaved} />}
    </>
  );
}
