const errorMessages: Record<string, string> = {
  "auth/email-already-in-use":
    "This email is already registered. Try logging in instead.",
  "auth/invalid-email": "That email address doesn't look right.",
  "auth/weak-password": "Password is too weak — use at least 6 characters.",
  "auth/missing-password": "Please enter a password.",
  "auth/invalid-credential": "Wrong email or password. Please try again.",
  "auth/wrong-password": "Wrong email or password. Please try again.",
  "auth/user-not-found": "No account found with this email.",
  "auth/too-many-requests":
    "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed":
    "Network error — check your internet connection.",
  "auth/operation-not-allowed":
    "Email/Password sign-in is not enabled in the Firebase console.",
};

export function friendlyAuthError(code: string): string {
  return (
    errorMessages[code] ??
    "Something went wrong. Please try again in a moment."
  );
}