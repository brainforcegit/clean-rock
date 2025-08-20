import { AuthHero } from "./components/AuthHero";
import { AuthForm } from "./components/AuthForm";

export default function AuthPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="w-full mx-auto grid grid-cols-1 lg:grid-cols-[60%_40%] min-h-screen">
        {/* Left Side - Features & Benefits - Hidden on mobile */}
        <div className="hidden lg:block">
          <AuthHero />
        </div>
        
        {/* Right Side - Sign Up Form - Full width on mobile */}
        <div className="lg:col-span-1">
          <AuthForm />
        </div>
      </div>
    </div>
  );
}