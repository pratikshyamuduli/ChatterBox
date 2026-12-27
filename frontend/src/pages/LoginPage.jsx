import AuthForm from "../components/AuthForm.jsx";
import { DEMO } from "../config.js";
import { useAuth } from "../context/AuthContext.jsx";
import { validateEmail, validatePassword } from "../utils/validate.js";

const FIELDS = [
  { name: "email", label: "Email", type: "email", autoComplete: "email", validate: validateEmail },
  { name: "password", label: "Password", type: "password", autoComplete: "current-password", validate: validatePassword },
];

export default function LoginPage() {
  const { login } = useAuth();
  return (
    <AuthForm
      title="Welcome back"
      fields={FIELDS}
      submitLabel="Log in"
      onSubmit={login}
      demo={DEMO}
      switchText="New here?"
      switchLabel="Create an account"
      switchTo="/signup"
    />
  );
}
