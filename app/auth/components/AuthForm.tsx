"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { FaGoogle } from "react-icons/fa6";

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  agreeMarketing: boolean;
  agreeTerms: boolean;
}

export function AuthForm() {
  const [formData, setFormData] = useState<FormData>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    country: "",
    agreeMarketing: false,
    agreeTerms: false
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (field: keyof FormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleStartTrial = async () => {
    setIsLoading(true);
    // TODO: Implement form submission logic
    setTimeout(() => {
      setIsLoading(false);
      window.location.href = '/dashboard';
    }, 2000);
  };

  const handleGoogleSignIn = async () => {
    // TODO: Implement Google sign-in logic
    window.location.href = '/dashboard';
  };

  return (
    <div className="flex flex-col justify-center min-h-screen p-2 sm:p-6 lg:p-12">
      <Card className="w-full max-w-md mx-auto border-[1px] border-dashed border-accent/50 py-6">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-xl font-light">Start your 30 day trial</CardTitle>
          <CardDescription className="text-sm font-light">
            Signed up already? <button className="text-primary hover:underline font-normal">Log in here</button>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Form Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                First Name <span className="text-primary">*</span>
              </label>
              <Input
                placeholder="Alex"
                value={formData.firstName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('firstName', e.target.value)}
                className="h-8 text-sm font-light"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                Last Name <span className="text-primary">*</span>
              </label>
              <Input
                placeholder="Smith"
                value={formData.lastName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('lastName', e.target.value)}
                className="h-8 text-sm font-light"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                Work Email <span className="text-primary">*</span>
              </label>
              <Input
                type="email"
                placeholder="alex@company.com"
                value={formData.email}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('email', e.target.value)}
                className="h-8 text-sm font-light"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                Phone Number <span className="text-primary">*</span>
              </label>
              <Input
                type="tel"
                placeholder="+1 650 213 7390"
                value={formData.phone}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('phone', e.target.value)}
                className="h-8 text-sm font-light"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
              Country/Region <span className="text-primary">*</span>
            </label>
            <Select onValueChange={(value) => handleInputChange('country', value)}>
              <SelectTrigger className="h-8 text-sm font-light">
                <SelectValue placeholder="Select country" />
              </SelectTrigger>
              <SelectContent className="bg-black border-none">
                <SelectItem value="us" className="text-sm font-light">United States</SelectItem>
                <SelectItem value="uk" className="text-sm font-light">United Kingdom</SelectItem>
                <SelectItem value="ca" className="text-sm font-light">Canada</SelectItem>
                <SelectItem value="au" className="text-sm font-light">Australia</SelectItem>
                <SelectItem value="sg" className="text-sm font-light">Singapore</SelectItem>
                <SelectItem value="de" className="text-sm font-light">Germany</SelectItem>
                <SelectItem value="fr" className="text-sm font-light">France</SelectItem>
                <SelectItem value="jp" className="text-sm font-light">Japan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Separator */}
          <Separator className="my-4" />

          {/* Checkboxes */}
          <div className="space-y-3">
            <div className="flex items-start space-x-2">
              <Checkbox 
                id="marketing"
                checked={formData.agreeMarketing}
                onCheckedChange={(checked) => handleInputChange('agreeMarketing', checked as boolean)}
                className="mt-0.5"
              />
              <label htmlFor="marketing" className="text-xs font-light text-muted-foreground leading-relaxed">
                I agree that airank.so may contact me with marketing communications about
                products, services, and events. (details to unsubscribe are in the{" "}
                <button className="text-primary hover:underline">Privacy Policy</button>).
              </label>
            </div>

            <div className="text-[10px] font-light text-muted-foreground leading-relaxed">
              This is a 30-day Free Trial of airank.so Platform. By clicking "Start free trial", I agree to the
              Additional Free Trial Terms for airank.so Platform Free Trial and the applicable Free Trial
              terms in the current version of airank.so&apos;s Master Subscription Agreement, both available
              at{" "}
              <button className="text-primary hover:underline">www.airank.so/agreements</button>
              , and airank.so&apos;s{" "}
              <button className="text-primary hover:underline">Privacy Policy</button>
              {" "}during my use of the Free
              Trial Service.
            </div>
          </div>

          {/* Submit Button */}
          <Button 
            onClick={handleStartTrial}
            disabled={isLoading}
            variant="accent"
            className="w-full h-9 text-sm font-normal"
          >
            {isLoading ? "Starting trial..." : "Start free trial"}
          </Button>

          {/* Google Sign In */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <Separator />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-light">
              <span className="bg-card px-2 text-muted-foreground">Or</span>
            </div>
          </div>

          <Button 
            onClick={handleGoogleSignIn}
            variant="white"
            className="w-full h-9 text-sm font-normal"
          >
            <FaGoogle className="w-3 h-3 mr-2" />
            Continue with Google
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}