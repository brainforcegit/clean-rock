"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";

interface SuccessMessageProps {
  onNewScan: () => void;
}

export default function SuccessMessage({ onNewScan }: SuccessMessageProps) {
  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <CheckCircle className="h-16 w-16 text-green-500" />
        </div>
        <CardTitle className="text-2xl">Scan Submitted Successfully!</CardTitle>
        <CardDescription>
          Your scan has been queued and will begin processing shortly
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-medium mb-2">What happens next?</h3>
          <ul className="list-disc pl-5 space-y-2">
            <li>Our system will begin collecting ranking data for your business and keywords</li>
            <li>This process typically takes 5-15 minutes depending on the number of pins and keywords</li>
            <li>You'll receive a notification when your results are ready</li>
            <li>You can view your scan results in the History section</li>
          </ul>
        </div>
      </CardContent>
      <CardFooter className="flex justify-center">
        <Button onClick={onNewScan}>Start Another Scan</Button>
      </CardFooter>
    </Card>
  );
} 