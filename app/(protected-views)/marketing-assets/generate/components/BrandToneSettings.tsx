"use client";

import { useState, useEffect, useCallback } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { useDropzone } from 'react-dropzone';
import { Palette, Save, Upload, X, FileText, File } from "lucide-react";
import { Id, Doc } from "@/convex/_generated/dataModel";

const toneExamples = [
  "Professional and authoritative",
  "Friendly and conversational", 
  "Bold and energetic",
  "Casual and approachable",
  "Sophisticated and elegant",
];

export function BrandToneSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const projects = useQuery(api.projects.getUserProjects, 
    user?.email ? { ownerEmail: user.email } : "skip"
  );
  const saveBrandTone = useMutation(api.brandTone.saveBrandTone);
  const generateUploadUrl = useMutation(api.brandTone.generateUploadUrl);
  const deleteFile = useMutation(api.brandTone.deleteFileFromBrandTone);

  const [selectedProjectId, setSelectedProjectId] = useState<Id<"projects"> | null>(null);
  const [tone, setTone] = useState("");
  const [examples, setExamples] = useState<string[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{
    fileId: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    uploadedAt: number;
  }>>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const existingTone = useQuery(
    api.brandTone.getBrandTone,
    user?.email && selectedProjectId 
      ? { ownerEmail: user.email, projectId: selectedProjectId } 
      : "skip"
  );

  useEffect(() => {
    if (projects && projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projects[0]._id);
    }
  }, [projects, selectedProjectId]);

  useEffect(() => {
    if (existingTone) {
      setTone(existingTone.tone);
      setExamples(existingTone.examples || []);
      setUploadedFiles(existingTone.files || []);
    } else {
      setTone("");
      setExamples([]);
      setUploadedFiles([]);
    }
  }, [existingTone]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!selectedProjectId) {
      toast({
        title: "No project selected",
        description: "Please select a project first",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      const newFiles = await Promise.all(
        acceptedFiles.map(async (file) => {
          // Get upload URL from Convex
          const uploadUrl = await generateUploadUrl();
          
          // Upload file to Convex storage
          const response = await fetch(uploadUrl, {
            method: "POST",
            headers: { "Content-Type": file.type },
            body: file,
          });

          if (!response.ok) {
            throw new Error(`Failed to upload ${file.name}`);
          }

          const { storageId } = await response.json();

          return {
            fileId: storageId,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type,
            uploadedAt: Date.now(),
          };
        })
      );

      setUploadedFiles([...uploadedFiles, ...newFiles]);
      toast({
        title: "Files uploaded",
        description: `${newFiles.length} file(s) uploaded successfully`,
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload files. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  }, [generateUploadUrl, selectedProjectId, toast, uploadedFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/*': ['.txt', '.md'],
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
  });

  const handleSave = async () => {
    if (!user?.email || !tone.trim() || !selectedProjectId) return;

    setIsSaving(true);
    try {
      await saveBrandTone({
        ownerEmail: user.email,
        projectId: selectedProjectId,
        tone,
        examples: examples.filter(e => e.trim()),
        files: uploadedFiles,
      });

      toast({
        title: "Brand tone saved",
        description: "Your brand tone has been saved",
      });
    } catch (error) {
      toast({
        title: "Save failed",
        description: "Failed to save brand tone",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!existingTone?._id) return;

    try {
      await deleteFile({
        brandToneId: existingTone._id,
        fileId,
      });
      setUploadedFiles(uploadedFiles.filter(f => f.fileId !== fileId));
      toast({
        title: "File deleted",
        description: "File has been removed",
      });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: "Failed to delete file",
        variant: "destructive",
      });
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-5 w-5" />
          Brand Tone
        </CardTitle>
        <CardDescription>
          Define your brand voice for consistent content
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Project</Label>
          <Select 
            value={selectedProjectId || ""} 
            onValueChange={(value) => setSelectedProjectId(value as Id<"projects">)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a project" />
            </SelectTrigger>
            <SelectContent>
              {projects?.filter((p: Doc<"projects">) => p.isActive).map((project: Doc<"projects">) => (
                <SelectItem key={project._id} value={project._id}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Brand Tone Description</Label>
          <Textarea
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            placeholder="Describe your brand's tone of voice..."
            rows={3}
          />
          <div className="flex flex-wrap gap-2 mt-2">
            {toneExamples.map((example) => (
              <Button
                key={example}
                variant="outline"
                size="sm"
                onClick={() => setTone(example)}
                className="text-xs"
              >
                {example}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Example Phrases (Optional)</Label>
          <Textarea
            value={examples.join("\n")}
            onChange={(e) => setExamples(e.target.value.split("\n"))}
            placeholder="Add phrases that show your brand voice (one per line)"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label>Reference Files</Label>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
              isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
            {isDragActive ? (
              <p>Drop the files here...</p>
            ) : (
              <div>
                <p className="text-sm text-gray-600">
                  Drop files or click to select
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Supports PDF, DOC, DOCX, TXT, MD files
                </p>
              </div>
            )}
          </div>

          {uploadedFiles.length > 0 && (
            <div className="space-y-2 mt-4">
              {uploadedFiles.map((file) => (
                <div key={file.fileId} className="flex items-center justify-between p-2 border rounded">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-gray-500" />
                    <div>
                      <p className="text-sm font-medium">{file.fileName}</p>
                      <p className="text-xs text-gray-500">{formatFileSize(file.fileSize)}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteFile(file.fileId)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button 
          onClick={handleSave} 
          disabled={isSaving || !tone.trim() || !selectedProjectId || isUploading}
          className="w-full"
        >
          {isSaving ? (
            <Save className="mr-2 h-4 w-4 animate-pulse" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save Brand Tone
        </Button>
      </CardContent>
    </Card>
  );
}