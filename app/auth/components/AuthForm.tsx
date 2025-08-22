"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { GoogleLogin } from '@react-oauth/google';

type AuthMode = 'login' | 'signup';

export function AuthForm() {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login, signup, googleLogin } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    
    try {
      if (mode === 'login') {
        await login(email, password);
        toast.success("Welcome back!");
      } else {
        await signup(email, password);
        toast.success("Account created successfully!");
      }
    } catch (error: any) {
      toast.error(error.message || `${mode === 'login' ? 'Login' : 'Signup'} failed`);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setMode(mode === 'login' ? 'signup' : 'login');
    setEmail("");
    setPassword("");
  };

  const handleGoogleSuccess = (credentialResponse: any) => {
    setIsLoading(true);
    googleLogin(credentialResponse)
      .then(() => {
        toast.success("Welcome! Successfully signed in with Google");
      })
      .catch((error: any) => {
        toast.error(error.message || "Google sign-in failed");
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const handleGoogleError = () => {
    toast.error("Google sign-in failed. Please try again.");
  };

  return (
    <div className="flex flex-col justify-center min-h-screen p-6">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <CardTitle>
            {mode === 'login' ? 'Welcome back' : 'Welcome - Signup for free'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Google Login at the top */}
          <div className="mb-6">
            <style jsx global>{`
              div[data-testid="google-sign-in-button"] {
                width: 100% !important;
                min-width: 100% !important;
              }
              div[data-testid="google-sign-in-button"] > div {
                width: 100% !important;
                min-width: 100% !important;
                justify-content: center !important;
              }
              div[data-testid="google-sign-in-button"] iframe {
                width: 100% !important;
                min-width: 100% !important;
              }
              div[data-testid="google-sign-in-button"] button {
                width: 100% !important;
                min-width: 100% !important;
              }
              .google-oauth-button {
                width: 100% !important;
                min-width: 100% !important;
              }
              .google-oauth-button > * {
                width: 100% !important;
                min-width: 100% !important;
                justify-content: center !important;
              }
              /* Target the specific Google button container when account is prefilled */
              .google-oauth-button [role="button"] {
                width: 100% !important;
                min-width: 100% !important;
                max-width: 100% !important;
              }
              /* Force full width even with account chips */
              .google-oauth-button [style*="width"] {
                width: 100% !important;
                min-width: 100% !important;
              }
            `}</style>
            <div className="w-full google-oauth-button">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                useOneTap={false}
                text="continue_with"
                theme="outline"
                size="large"
                shape="rectangular"
                width="100%"
              />
            </div>
          </div>

          <div className="mb-4">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-muted-foreground/20" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">or</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm text-muted-foreground">
                Email <span className="text-primary">*</span>
              </label>
              <Input
                type="email"
                placeholder="alex@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className=""
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm text-muted-foreground">
                Password <span className="text-primary">*</span>
              </label>
              <Input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className=""
                required
              />
            </div>

            <Button 
              type="submit"
              disabled={isLoading}
              variant="default"
              className="w-full"
            >
              {isLoading 
                ? (mode === 'login' ? "Logging in..." : "Creating account...") 
                : (mode === 'login' ? "Log in" : "Create Free Account")
              }
            </Button>
          </form>

          {mode === 'signup' && (
            <div className="mt-4 text-sm text-muted-foreground">
              This is a 30-day Free Trial of trackings.ai Platform. By clicking "Create Free Account", 
              you agree to our terms and conditions.
            </div>
          )}

          {/* Login/Signup toggle at the bottom */}
          <div className="mt-6 text-center">
            <span className="text-sm text-muted-foreground">
              {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
            </span>
            <button 
              onClick={toggleMode}
              className="text-sm text-primary hover:underline"
            >
              {mode === 'login' ? 'Sign up here' : 'Log in here'}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}