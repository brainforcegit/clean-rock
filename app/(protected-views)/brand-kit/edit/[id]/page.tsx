"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, ArrowLeft, Loader2 } from 'lucide-react'; // Added Loader2
import { toast } from "@/components/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Sample font list - should be consistent with the new page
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

// Mock fetch function
const fetchBrandKit = async (id: string) => {
  console.log(`Fetching mock brand kit with id: ${id}`);
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 500));
  // Return mock data based on ID - find from a mock source or return a default
  const mockData = {
    id: id,
    name: `Brand Kit ${id}`, // Example name
    headingFont: availableFonts[1].value, // Poppins example
    bodyFont: availableFonts[2].value, // Roboto example
    // Thumbnails would be fetched here too
  };
  // Simulate not found
  if (id === 'not-found') {
    return null;
  }
  return mockData;
};

const EditBrandKitPage = () => {
  const router = useRouter();
  const params = useParams();
  const kitId = params.id as string;

  const [kitName, setKitName] = useState("");
  const [headingFont, setHeadingFont] = useState<string>("");
  const [bodyFont, setBodyFont] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Sample thumbnails - in production these would come from your backend
  const [thumbnails] = useState([
    {
      id: '1',
      url: 'https://images.unsplash.com/photo-1661956602116-aa6865609028?w=400&h=300&fit=crop',
      alt: 'Tech Workspace Setup'
    },
    {
      id: '2',
      url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=300&fit=crop',
      alt: 'Code on Screen'
    },
    {
      id: '3',
      url: 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=400&h=300&fit=crop',
      alt: 'Modern Office'
    }
  ]);

  useEffect(() => {
    if (kitId) {
      setIsLoading(true);
      fetchBrandKit(kitId)
        .then(data => {
          if (data) {
            setKitName(data.name);
            setHeadingFont(data.headingFont || availableFonts[0].value);
            setBodyFont(data.bodyFont || availableFonts[0].value);
            setError(null);
          } else {
            setError("Brand kit not found.");
            toast({ variant: "destructive", title: "Error", description: "Brand kit not found." });
            // Optionally redirect if not found after showing toast
            // router.push('/brand-kit');
          }
        })
        .catch(err => {
          console.error("Error fetching brand kit:", err);
          setError("Failed to load brand kit data.");
          toast({ variant: "destructive", title: "Error", description: "Failed to load brand kit data." });
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [kitId]);

  const handleUpdate = () => {
    // Add logic to update the brand kit data
    console.log("Updating brand kit...", { kitId, kitName, headingFont, bodyFont });
    toast({
      title: "Brand Kit Updated",
      description: "Your brand kit changes have been saved.",
    });
    // Redirect back to the list page after update
    router.push('/brand-kit');
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4 md:px-6 lg:px-8 max-w-4xl flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8 px-4 md:px-6 lg:px-8 max-w-4xl">
         <Button variant="outline" size="sm" onClick={() => router.push('/brand-kit')} className="mb-4">
           <ArrowLeft className="mr-2 h-4 w-4" />
           Back to List
         </Button>
        <Card className="border-destructive bg-destructive/10">
          <CardHeader>
            <CardTitle className="text-destructive">Error</CardTitle>
            <CardDescription className="text-destructive">{error}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 md:px-6 lg:px-8 max-w-4xl">
      <Button variant="outline" size="sm" onClick={() => router.back()} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>
            
      <div className="grid gap-8">
        {/* Kit Name Section */}
        <Card>
          <CardHeader>
            <CardTitle>Brand Kit Name</CardTitle>
            <CardDescription>Give your brand kit a recognizable name.</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="kit-name" className="sr-only">Kit Name</Label>
            <Input 
              id="kit-name" 
              placeholder="e.g., Primary Brand, Summer Campaign" 
              value={kitName}
              onChange={(e) => setKitName(e.target.value)} 
            />
          </CardContent>
        </Card>
        
        {/* Thumbnails Section */}
        <Card>
          <CardHeader>
            <CardTitle>Thumbnails</CardTitle>
            <CardDescription>Manage thumbnails associated with this brand kit.</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Existing Thumbnails Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {thumbnails.map((thumbnail) => (
                <div key={thumbnail.id} className="relative group">
                  <img
                    src={thumbnail.url}
                    alt={thumbnail.alt}
                    className="w-full aspect-video object-cover rounded-lg border border-border"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                    <Button variant="destructive" size="sm">
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Upload New Thumbnails */}
            <div className="flex flex-col items-center justify-center gap-4 border-2 border-dashed border-muted rounded-lg p-8 text-center">
              <div className="text-muted-foreground">
                <Upload className="h-10 w-10 mx-auto mb-2" />
                <p>Drag & drop new thumbnails here, or click to browse</p>
                <p className="text-xs">(Upload multiple PNG/JPG files. Max size: 2MB each)</p>
              </div>
              <Button variant="outline" size="sm">Upload Thumbnails</Button>
            </div>
          </CardContent>
        </Card>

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
          <Button onClick={handleUpdate}>Update Brand Kit</Button>
        </div>
      </div>
    </div>
  );
};

export default EditBrandKitPage; 