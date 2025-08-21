"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentConvexUser } from '@/hooks/useCurrentConvexUser';
import { useDjangoUserId } from '@/store/djangoUserIdStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface UserVerificationProps {
  children: React.ReactNode;
}

export function UserVerification({ children }: UserVerificationProps) {
  const { djangoUserId } = useDjangoUserId();
  const convexUser = useCurrentConvexUser();
  const { logout } = useAuth();
  const router = useRouter();

  // If we have a djangoUserId but no Convex user, they need to sign up
  if (djangoUserId && convexUser === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <CardTitle>Account Not Found</CardTitle>
            </div>
            <CardDescription>
              You don't have an account with our system yet. Please sign up to create your account and access the dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              It looks like you're trying to login with credentials that aren't registered in our system. 
              Please sign up first to create your account.
            </p>
            <div className="flex gap-3">
              <Button 
                onClick={() => {
                  logout();
                  router.push('/auth');
                }}
                variant="default"
                className="flex-1"
              >
                Go to Sign Up
              </Button>
              <Button 
                onClick={logout}
                variant="outline"
                className="flex-1"
              >
                Logout
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // If user exists in Convex, show the children
  return <>{children}</>;
}