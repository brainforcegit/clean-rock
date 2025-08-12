"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, ArrowLeft } from 'lucide-react';
import { toast } from "@/components/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Sample font list (replace with actual available fonts)
const availableFonts = [
  { name: "Inter", value: "'Inter', sans-serif" },
  { name: "Poppins", value: "'Poppins', sans-serif" },
  { name: "Roboto", value: "'Roboto', sans-serif" },
  { name: "Open Sans", value: "'Open Sans', sans-serif" },
  { name: "Lato", value: "'Lato', sans-serif" },
  { name: "Montserrat", value: "'Montserrat', sans-serif" },
  { name: "Playfair Display", value: "'Playfair Display', serif" },
  { name: "Merriweather", value: "'Merriweather', serif" },
];

const NewBrandKitPage = () => {
  const router = useRouter();
  const [headingFont, setHeadingFont] = useState<string>(availableFonts[0].value);
  const [bodyFont, setBodyFont] = useState<string>(availableFonts[0].value);

  // Add state management for other form fields later

  const handleSave = () => {
    // Add logic to save the brand kit data
    console.log("Saving brand kit...", { headingFont, bodyFont });
    toast({
      title: "Brand Kit Saved",
      description: "Your new brand kit has been created.",
    });
    // Redirect back to the list page after save
    router.push('/brand-kit');
  };

  return (
    <div className="container mx-auto py-8 px-4 md:px-6 lg:px-8 max-w-4xl">
      <Button variant="outline" size="sm" onClick={() => router.back()} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>
      
      <h1 className="text-3xl font-bold tracking-tight mb-6">Create New Brand Kit</h1>
      
      <div className="grid gap-8">
        {/* Kit Name Section */}
        <Card>
          <CardHeader>
            <CardTitle>Brand Kit Name</CardTitle>
            <CardDescription>Give your brand kit a recognizable name.</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="kit-name" className="sr-only">Kit Name</Label>
            <Input id="kit-name" placeholder="e.g., Primary Brand, Summer Campaign" />
          </CardContent>
        </Card>
        
        {/* Thumbnails Section (Previously Logo) */}
        <Card>
          <CardHeader>
            <CardTitle>Thumbnails</CardTitle>
            <CardDescription>Upload thumbnails associated with this brand kit.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4 border-2 border-dashed border-muted rounded-lg p-8 text-center">
            <div className="text-muted-foreground">
              <Upload className="h-10 w-10 mx-auto mb-2" />
              <p>Drag & drop thumbnails here, or click to browse.</p>
              <p className="text-xs">(Upload multiple PNG/JPG files. Max size: 2MB each)</p>
            </div>
            <Button variant="outline" size="sm">Upload Thumbnails</Button>
            {/* Placeholder for displaying uploaded thumbnails preview */}
          </CardContent>
        </Card>

        {/* Colors Section Removed */}

        {/* Fonts Section */}
        <Card>
          <CardHeader>
            <CardTitle>Brand Fonts</CardTitle>
            <CardDescription>Specify the fonts used for headings and body text.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Heading Font */}
            <div className="space-y-2">
              <Label htmlFor="heading-font">Heading Font</Label>
              <Select value={headingFont} onValueChange={setHeadingFont}>
                <SelectTrigger id="heading-font">
                  <SelectValue placeholder="Select heading font" />
                </SelectTrigger>
                <SelectContent>
                  {availableFonts.map((font) => (
                    <SelectItem key={font.value} value={font.value} style={{ fontFamily: font.value }}>
                      {font.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Font used for titles and headings.</p>
              <div className="p-4 border rounded-md bg-background" style={{ fontFamily: headingFont }}>
                <h3 className="text-xl font-bold">Heading Font Preview</h3>
              </div>
            </div>
            {/* Body Font */}
            <div className="space-y-2">
              <Label htmlFor="body-font">Body Font</Label>
              <Select value={bodyFont} onValueChange={setBodyFont}>
                <SelectTrigger id="body-font">
                  <SelectValue placeholder="Select body font" />
                </SelectTrigger>
                <SelectContent>
                  {availableFonts.map((font) => (
                    <SelectItem key={font.value} value={font.value} style={{ fontFamily: font.value }}>
                      {font.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Font used for paragraphs and standard text.</p>
              <div className="p-4 border rounded-md bg-background" style={{ fontFamily: bodyFont }}>
                <p>This is a preview of the body font. Use it for descriptions and standard text content.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => router.push('/brand-kit')}>Cancel</Button>
          <Button onClick={handleSave}>Save Brand Kit</Button>
        </div>
      </div>
    </div>
  );
};

export default NewBrandKitPage; 