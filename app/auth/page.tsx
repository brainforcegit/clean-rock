import { AuthHero } from "./components/AuthHero";
import { AuthForm } from "./components/AuthForm";

export default function AuthPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 min-h-screen">
        {/* Left Side - Features & Benefits */}
        <AuthHero />
        
        {/* Right Side - Sign Up Form */}
        <AuthForm />
      </div>
    </div>
  );
}