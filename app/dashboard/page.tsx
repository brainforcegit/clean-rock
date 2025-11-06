"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "../contexts/AuthContext";
import { useCurrentConvexUser } from "../hooks/useCurrentConvexUser";
import {
  Zap,
  Settings,
  CreditCard,
  BookOpen,
  Rocket,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";

export default function DashboardPage() {
  const { isLoading: isAuthLoading } = useAuth();
  const convexUser = useCurrentConvexUser();

  const isDataLoading = isAuthLoading || !convexUser;

  if (isDataLoading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-10 w-64 mb-4" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Welcome to Your Dashboard 👋
        </h1>
        <p className="text-muted-foreground">
          Get started by exploring the features below or building your own.
        </p>
      </div>

      {/* User Info Card */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            Your Account
          </CardTitle>
          <CardDescription>Current subscription and credits</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="text-lg font-semibold">{convexUser.email}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Subscription</p>
              <p className="text-lg font-semibold">
                {convexUser.subscriptionTier || "Free"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                Credits Available
              </p>
              <p className="text-lg font-semibold text-primary">
                {convexUser.currentCycleCreditsAvailable.toLocaleString()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Settings Card */}
        <Link href="/dashboard/settings" className="block group">
          <Card className="border-border hover:border-primary/50 transition-all duration-200 hover:shadow-lg h-full">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-colors">
                <Settings className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-xl">Settings</CardTitle>
              <CardDescription>
                Manage your account settings and preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="ghost" className="w-full group-hover:bg-primary/10">
                Go to Settings →
              </Button>
            </CardContent>
          </Card>
        </Link>

        {/* Billing Card */}
        <Link href="/dashboard/billing" className="block group">
          <Card className="border-border hover:border-primary/50 transition-all duration-200 hover:shadow-lg h-full">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-colors">
                <CreditCard className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-xl">Billing</CardTitle>
              <CardDescription>
                View your subscription and purchase credits
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="ghost" className="w-full group-hover:bg-primary/10">
                Manage Billing →
              </Button>
            </CardContent>
          </Card>
        </Link>

        {/* Documentation Card */}
        <a
          href="https://github.com/your-repo#readme"
          target="_blank"
          rel="noopener noreferrer"
          className="block group"
        >
          <Card className="border-border hover:border-primary/50 transition-all duration-200 hover:shadow-lg h-full">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-colors">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-xl">Documentation</CardTitle>
              <CardDescription>
                Learn how to build features and use the boilerplate
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="ghost" className="w-full group-hover:bg-primary/10">
                Read Docs →
              </Button>
            </CardContent>
          </Card>
        </a>
      </div>

      {/* Getting Started Card */}
      <Card className="border-primary/50 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            <Rocket className="h-6 w-6 text-primary" />
            Ready to Build?
          </CardTitle>
          <CardDescription className="text-base">
            Start by creating your first feature following the engineer testing assignment
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="prose prose-sm max-w-none">
            <p className="text-muted-foreground">
              This boilerplate includes everything you need to build production-ready SaaS features:
            </p>
            <ul className="text-muted-foreground space-y-1">
              <li>✅ Complete authentication system with Django JWT</li>
              <li>✅ Credit-based billing with Stripe integration</li>
              <li>✅ Real-time database with Convex</li>
              <li>✅ Modern UI with shadcn/ui components</li>
              <li>✅ Full TypeScript type safety</li>
            </ul>
          </div>
          <div className="pt-4 border-t border-border">
            <p className="text-sm font-semibold text-foreground mb-3">
              📝 Sample Assignment: Build a Notes Feature
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Check the README.md file for a complete engineer testing assignment that will help you
              understand the architecture and best practices.
            </p>
            <Button asChild variant="default" className="w-full sm:w-auto">
              <Link href="#sample-task">
                View Assignment →
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
