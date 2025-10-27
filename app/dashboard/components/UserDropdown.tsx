"use client";

import { useState } from "react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "../../components/ui/dropdown-menu";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  LogOut,
  Crown,
  Settings as SettingsIcon,
  Sun,
  Moon,
  FileText,
  Receipt
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useCurrentConvexUser } from "../../hooks/useCurrentConvexUser";
import { useTheme } from "next-themes";
import Link from "next/link";

interface UserDropdownProps {
  onClose?: () => void;
}

export function UserDropdown({ onClose }: UserDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { logout } = useAuth();
  const convexUser = useCurrentConvexUser();
  const { theme, setTheme } = useTheme();

  if (!convexUser) return null;

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    onClose?.();
  };

  const handleMenuClick = () => {
    setIsOpen(false);
    onClose?.();
  };

  const handleThemeToggle = () => {
    setTheme(theme === "light" ? "dark" : "light");
    setIsOpen(false);
    onClose?.();
  };

  const isFreeTier = !convexUser.subscriptionTier || convexUser.subscriptionTier === "free";

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className="w-full justify-between p-3 h-auto hover:bg-muted/50"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center shrink-0">
              <span className="text-xs font-medium">
                {convexUser.email ? convexUser.email.substring(0, 2).toUpperCase() : 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-medium truncate">{convexUser.email || 'User'}</p>
              <div className="flex items-center gap-1">
                <p className="text-xs text-muted-foreground capitalize">
                  {convexUser.subscriptionTier} Plan
                </p>
                {!isFreeTier && (
                  <Crown className="h-3 w-3 text-primary" />
                )}
              </div>
            </div>
          </div>
          {isOpen ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" side="right" className="w-56">
        <DropdownMenuItem asChild>
          <Link href="/dashboard/settings" className="flex items-center gap-2" onClick={handleMenuClick}>
            <SettingsIcon className="h-4 w-4" />
            <span>Settings</span>
          </Link>
        </DropdownMenuItem>
        
        <DropdownMenuItem asChild>
          <Link href="/dashboard/billing/invoices" className="flex items-center gap-2" onClick={handleMenuClick}>
            <FileText className="h-4 w-4" />
            <span>Invoices</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href="/dashboard/settings/credit-history" className="flex items-center gap-2" onClick={handleMenuClick}>
            <Receipt className="h-4 w-4" />
            <span>Credit History</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        {!isFreeTier && (
          <DropdownMenuItem asChild>
            <Link href="/dashboard/billing" className="flex items-center gap-2" onClick={handleMenuClick}>
              <CreditCard className="h-4 w-4" />
              <span>Manage Subscription</span>
            </Link>
          </DropdownMenuItem>
        )}
        
        <DropdownMenuItem 
          onClick={handleThemeToggle}
          className="flex items-center gap-2"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
        </DropdownMenuItem>
        
        {isFreeTier && (
          <DropdownMenuItem asChild>
            <Link href="/dashboard/billing" className="flex items-center gap-2 text-foreground hover:text-foreground" onClick={handleMenuClick}>
              <Crown className="h-4 w-4" />
              <span>Upgrade Plan</span>
            </Link>
          </DropdownMenuItem>
        )}
        
        <DropdownMenuSeparator />
        
        <DropdownMenuItem 
          onClick={handleLogout}
          className="flex items-center gap-2 text-foreground hover:text-foreground focus:text-foreground"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
