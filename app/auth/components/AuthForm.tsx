"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

type AuthMode = 'login' | 'signup';

export function AuthForm() {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login, signup } = useAuth();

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

  return (
    <div className="flex flex-col justify-center min-h-screen p-2 sm:p-6 lg:p-12">
      <Card className="w-full max-w-md mx-auto border-[1px] border-dashed border-accent/50 py-6">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-xl font-light">
            {mode === 'login' ? 'Welcome back' : 'Start your 30 day trial'}
          </CardTitle>
          <CardDescription className="text-sm font-light">
            {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
            <button 
              onClick={toggleMode}
              className="text-primary hover:underline font-normal"
            >
              {mode === 'login' ? 'Sign up here' : 'Log in here'}
            </button>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                Email <span className="text-primary">*</span>
              </label>
              <Input
                type="email"
                placeholder="alex@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-8 text-sm font-light"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                Password <span className="text-primary">*</span>
              </label>
              <Input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-8 text-sm font-light"
                required
              />
            </div>

            <Button 
              type="submit"
              disabled={isLoading}
              variant="accent"
              className="w-full h-9 text-sm font-normal"
            >
              {isLoading 
                ? (mode === 'login' ? "Logging in..." : "Creating account...") 
                : (mode === 'login' ? "Log in" : "Start free trial")
              }
            </Button>
          </form>

          {mode === 'signup' && (
            <div className="mt-4 text-[10px] font-light text-muted-foreground leading-relaxed">
              This is a 30-day Free Trial of airank.so Platform. By clicking "Start free trial", 
              you agree to our terms and conditions.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}