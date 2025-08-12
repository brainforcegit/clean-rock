"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Upload, Sparkles, ArrowRight } from "lucide-react"

type Mode = "upload" | "describe"

export default function CreateThumbnailPage() {
  const [mode, setMode] = useState<Mode>("describe")

  return (
    <div className="container mx-auto py-10">
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-bold mb-1">Create Thumbnail</h1>
        <p className="text-muted-foreground">
          Choose how you want to create your thumbnail
        </p>
      </div>

      <div className="max-w-2xl">
        <ToggleContainer>
          <Label htmlFor="creation-mode" className="text-sm font-medium flex items-center gap-2 cursor-pointer">
             <Upload size={18} className={mode === 'upload' ? 'text-primary' : 'text-muted-foreground'} /> Upload Video
          </Label>
          <Switch
            id="creation-mode"
            checked={mode === "describe"}
            onCheckedChange={(checked) => setMode(checked ? "describe" : "upload")}
            aria-label="Toggle between uploading a video and describing a thumbnail"
          />
          <Label htmlFor="creation-mode" className="text-sm font-medium flex items-center gap-2 cursor-pointer">
            <Sparkles size={18} className={mode === 'describe' ? 'text-primary' : 'text-muted-foreground'} /> Describe Thumbnail
          </Label>
        </ToggleContainer>
      </div>

      <div className="flex gap-8 mt-8">
        <div className="flex-1 max-w-2xl">
          {mode === "describe" && (
            <Card>
              <CardHeader>
                <CardTitle>Describe Your Thumbnail</CardTitle>
                <CardDescription>
                Be specific about objects, style, colors, and mood for best results
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                   <Textarea
                     id="thumbnail-description"
                     placeholder="e.g., 'A professional looking thumbnail showing a laptop with code on the screen, with a modern tech feel'"
                     className="min-h-[100px]"
                   />
                   <p className="text-xs text-muted-foreground">
                     
                   </p>
                <div className="space-y-2">
                   <Label htmlFor="brand-kit-select-describe">Select Brand Kit</Label>
                    <Select>
                      <SelectTrigger id="brand-kit-select-describe">
                        <SelectValue placeholder="Select brand kit..." />
                      </SelectTrigger>
                      <SelectContent>
                        {/* TODO: Populate with actual brand kits */}
                        <SelectItem value="brand-kit-1">Brand Kit 1</SelectItem>
                        <SelectItem value="brand-kit-2">Brand Kit 2</SelectItem>
                      </SelectContent>
                    </Select>
                </div>
                <Button className="w-full">
                  Generate Thumbnail <Sparkles className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )}

          {mode === "upload" && (
            <Card>
              <CardHeader>
                <CardTitle>Upload Video</CardTitle>
                <CardDescription>
                  Upload a video to extract frames for your thumbnail
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* TODO: Implement Drag and Drop Upload */}
                <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-muted rounded-lg text-center">
                   <Upload className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="font-medium mb-1">Drag and drop your video here</p>
                  <p className="text-sm text-muted-foreground mb-4">MP4, MOV, or AVI (max. 1GB)</p>
                  <Button variant="outline">Browse Files</Button>
                </div>
                 <div className="space-y-2">
                   <Label htmlFor="brand-kit-select-upload">Select Brand Kit</Label>
                    <Select>
                      <SelectTrigger id="brand-kit-select-upload">
                        <SelectValue placeholder="Select brand kit..." />
                      </SelectTrigger>
                      <SelectContent>
                        {/* TODO: Populate with actual brand kits */}
                        <SelectItem value="brand-kit-1">Brand Kit 1</SelectItem>
                        <SelectItem value="brand-kit-2">Brand Kit 2</SelectItem>
                      </SelectContent>
                    </Select>
                </div>
                <Button className="w-full">
                  Continue <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="w-1/3 sticky top-10 h-fit">
           <Card>
              <CardHeader>
                 <CardTitle>Brand Kit Preview</CardTitle>
              </CardHeader>
              <CardContent>
                 <p className="text-muted-foreground text-sm">Select a brand kit to see a preview.</p>
                 <div className="mt-4 space-y-4">
                    <div>
                       <h4 className="font-medium mb-1">Colors</h4>
                       <div className="flex gap-2">
                          <div className="w-6 h-6 rounded bg-gray-300"></div>
                          <div className="w-6 h-6 rounded bg-gray-400"></div>
                          <div className="w-6 h-6 rounded bg-gray-500"></div>
                       </div>
                    </div>
                    <div>
                       <h4 className="font-medium mb-1">Logo</h4>
                       <div className="w-16 h-16 flex items-center justify-center bg-gray-200 rounded text-muted-foreground">
                          Logo
                       </div>
                    </div>
                 </div>
              </CardContent>
           </Card>
        </div>
      </div>
    </div>
  )
}

const ToggleContainer = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center justify-center gap-4 p-4 border rounded-lg bg-background shadow-sm">
    {children}
  </div>
) 