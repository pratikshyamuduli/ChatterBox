import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import MainLayout from "./layout/MainLayout.jsx";
import PhoneFrame from "./layout/PhoneFrame.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import FeedPage from "./pages/FeedPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import SignupPage from "./pages/SignupPage.jsx";

// The keys below rebuild a page when the person changes, so old data is never shown.

function Feed() {
  const { user } = useAuth();
  return <FeedPage key={user?._id ?? "guest"} />;
}

function MyProfile() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace state={{ from: "/profile" }} />;
  return <ProfilePage key={user._id} userId={user._id} />;
}

function PublicProfile() {
  const { user } = useAuth();
  const { userId } = useParams();
  if (user?._id === userId) return <Navigate to="/profile" replace />;
  return <ProfilePage key={`${userId}-${user?._id}`} userId={userId} />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PhoneFrame />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Feed />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/profile" element={<MyProfile />} />
          <Route path="/u/:userId" element={<PublicProfile />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>
    </Routes>
  );
}
