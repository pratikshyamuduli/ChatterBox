import { useNavigate } from "react-router-dom";
import Message from "../components/Message.jsx";

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <Message
      titleComponent="h1"
      title="Page not found"
      text="This link doesn't lead anywhere."
      actionLabel="Go to the feed"
      onAction={() => navigate("/")}
    />
  );
}
