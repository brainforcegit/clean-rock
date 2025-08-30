import { redirect } from "next/navigation";

export default function RootRedirect() {
  // Always send users landing on the app root to the dashboard.
  // Unauthenticated users will be redirected to /auth by the dashboard's ProtectedRoute.
  redirect("/dashboard");
}
