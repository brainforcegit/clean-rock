import { AuthHero } from "./components/AuthHero";
import { AuthForm } from "./components/AuthForm";

export default function AuthPage() {
  return (
    <div className="min-h-screen bg-background pt-10">
      <div className="w-full mx-auto grid grid-cols-1 lg:grid-cols-3 min-h-screen">
        {/* Left Side - Sign Up Form: 2/3 width on desktop */}
        <div className="lg:col-span-2">
          <AuthForm />
        </div>
        
        {/* Right Side - Features & Benefits: 1/3 width on desktop; hidden on mobile */}
        <div className="hidden lg:block lg:col-span-1">
          <AuthHero />
        </div>
      </div>
    </div>
  );
}
