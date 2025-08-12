import { ShareInfoVerificationBadge } from "./components/ShareInfoVerificationBadge";
import LocalSEOTip from "./components/LocalSEOTip";

export default function ShareInfoPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
      <ShareInfoVerificationBadge />
      <LocalSEOTip />
    </main>
  );
}