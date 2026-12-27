import { OAuth2Client } from "google-auth-library";
import { GOOGLE_CLIENT_ID } from "./config.js";
import { HttpError } from "./errors.js";

const client = new OAuth2Client();

// The browser gets a signed "ID token" from Google and sends it to us. We never trust its contents
// until Google's library has checked the signature, the expiry date, and that it was made for our
// app (the audience). Otherwise anyone could write a token with someone else's email in it.
export async function verifyGoogleToken(credential) {
  if (!GOOGLE_CLIENT_ID) throw new HttpError(503, "Google sign-in is not available right now");
  if (typeof credential !== "string" || !credential) throw new HttpError(400, "Google sign-in failed. Please try again.");

  let person;
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    person = ticket.getPayload();
  } catch {
    throw new HttpError(400, "Google sign-in failed. Please try again.");
  }
  if (!person?.sub || !person.email || person.email_verified !== true) {
    throw new HttpError(403, "Your Google email address is not verified");
  }
  return { googleId: person.sub, email: person.email.toLowerCase(), name: (person.name ?? "").trim().slice(0, 50) };
}
