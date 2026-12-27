import AuthForm from "../components/AuthForm.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { validateEmail, validateNewPassword, validateUsername } from "../utils/validate.js";

const FIELDS = [
  { name: "username", label: "Username", type: "text", autoComplete: "username", validate: validateUsername },
  { name: "email", label: "Email", type: "email", autoComplete: "email", validate: validateEmail },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password", validate: validateNewPassword },
];

export default function SignupPage() {
  const { signup } = useAuth();
  return (
    <AuthForm
      title="Create your account"
      fields={FIELDS}
      submitLabel="Sign up"
      onSubmit={signup}
      switchText="Already have an account?"
      switchLabel="Log in"
      switchTo="/login"
    />
  );
}
