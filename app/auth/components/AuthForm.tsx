"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { GoogleLogin } from '@react-oauth/google';
import Marquee from "react-fast-marquee";
import Image from "next/image";
import { Star } from "lucide-react";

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
    <Card className="w-full max-w-4xl border-[2px] border-border bg-card overflow-hidden" style={{
      boxShadow: `
        0 0 100px 60px rgba(0, 0,0, 0.1),
        0 0 200px 120px rgba(255, 255, 255, 0.4),
        0 0 350px 200px rgba(255, 255, 255, 0.35),
        0 0 500px 300px rgba(255, 255, 255, 0.3),
        0 0 700px 450px rgba(255, 255, 255, 0.25),
        0 0 900px 600px rgba(255, 255, 255, 0.2),
        0 0 1100px 750px rgba(255, 255, 255, 0.15),
        0 0 1300px 900px rgba(255, 255, 255, 0.1),
        0 25px 50px -12px rgba(0, 0, 0, 0.2)
      `
    }}>
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* Left Pane - Auth Form */}
        <div className="p-6 lg:p-8">
          <div className="mb-6">
            <CardTitle className="text-2xl mb-2">
              {mode === 'login' ? 'Welcome back' : 'Get started with Trackings.ai'}
            </CardTitle>
            <CardDescription className="text-sm">
              {mode === 'login'
                ? 'Sign in to your account to continue'
                : 'Start tracking your AI search rankings in 5 minutes'}
            </CardDescription>
          </div>
          {/* Google Login at the top */}
          <div className="mb-6">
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


          {/* Login/Signup toggle at the bottom */}
          <div className="mt-6 text-center lg:text-left">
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
        </div>

        {/* Right Pane - Testimonial & Social Proof */}
        <div className="hidden lg:flex flex-col justify-center bg-muted/30 border-l border-border p-8 space-y-6">
          {/* Testimonial Quote */}
          <div>
            <div className="flex items-start gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center overflow-hidden flex-shrink-0">
                <Image
                  src="/jacky.png"
                  alt="Jacky Chou"
                  width={48}
                  height={48}
                  className="object-cover w-full h-full dark:invert"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-sm font-medium text-foreground">Jacky Chou</h3>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className="w-3 h-3 status-warning fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Founder of Trackings.ai</p>
              </div>
            </div>
            <blockquote className="text-sm text-muted-foreground leading-relaxed">
              "Trackings.ai has helped over <span className="text-foreground font-medium">500+</span> businesses track & improve their local LLM search rankings."
            </blockquote>
          </div>

          {/* AI Engines Marquee */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide text-center">
              Track Across All AI Search Engines
            </p>
            <div className="overflow-hidden relative">
              <div className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-muted/30 via-transparent to-muted/30 pointer-events-none z-10 w-full"></div>
              <Marquee
                speed={20}
                autoFill={true}
                className="py-1"
              >
                <div className="flex items-center gap-8 mx-4">
                  <div className="flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity">
                    <Image
                      src="/1.png"
                      alt="Claude"
                      width={32}
                      height={32}
                      className="object-contain dark:invert"
                    />
                  </div>
                  <div className="flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity">
                    <Image
                      src="/2.png"
                      alt="Gemini"
                      width={32}
                      height={32}
                      className="object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity">
                    <Image
                      src="/3.png"
                      alt="ChatGPT"
                      width={32}
                      height={32}
                      className="object-contain dark:invert"
                    />
                  </div>
                  <div className="flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity">
                    <Image
                      src="/perplexity.png"
                      alt="Perplexity"
                      width={32}
                      height={32}
                      className="object-contain dark:invert"
                    />
                  </div>
                </div>
              </Marquee>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}