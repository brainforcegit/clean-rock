"use client";

import { AuthForm } from "./components/AuthForm";
import { DashboardPreview } from "./components/DashboardPreview";

export default function AuthPage() {
  return (
    <div className="relative min-h-screen bg-background overflow-hidden pt-12 scrollbar-none">
      {/* Dashboard Preview Background */}
      <div className="absolute inset-0 pt-12 overflow-hidden scrollbar-none">
        <DashboardPreview />
      </div>

      {/* Tiny blur layer */}
      <div className="absolute inset-0 pt-12 backdrop-blur-[0px] bg-foreground/20"></div>

      {/* Radial gradient vignette overlay that darkens edges */}
      <div
        className="absolute inset-0 pt-12 animate-fade-in"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, hsl(var(--background)) 100%)',
          animationDelay: '0ms'
        }}
      />

      {/* Centered Auth Card */}
      <div className="relative z-[60] flex items-center justify-center min-h-[calc(100vh-3rem)] p-4 animate-fade-in" style={{ animationDelay: '0ms' }}>
        <AuthForm />
      </div>
    </div>
  );
}
