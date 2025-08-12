"use client";

import { useState, useRef } from "react";
import { 
  File, 
  FileType, 
  Paperclip, 
  Upload, 
  X,
  AlertCircle 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface FileObject {
  id: string;
  name: string;
  type: string;
  size: string;
  url: string;
}

interface FileUploadProps {
  files: FileObject[];
  onAddFiles: (newFiles: FileObject[]) => void;
  onDeleteFile: (fileId: string) => void;
  maxSize?: number; // Maximum file size in MB
  allowedTypes?: string[]; // Array of allowed MIME types
  maxFiles?: number; // Maximum number of files
}

export function FileUpload({
  files,
  onAddFiles,
  onDeleteFile,
  maxSize = 10, // Default to 10MB
  allowedTypes = [], // Default to allow all types
  maxFiles = 10, // Default to max 10 files
}: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if (event.target.files && event.target.files.length > 0) {
      // Check if adding these files would exceed the maxFiles limit
      if (files.length + event.target.files.length > maxFiles) {
        setError(`You can only upload a maximum of ${maxFiles} files.`);
        event.target.value = '';
        return;
      }
      
      const newFiles: FileObject[] = [];
      
      Array.from(event.target.files).forEach(file => {
        // Check file size
        if (file.size > maxSize * 1024 * 1024) {
          setError(`File ${file.name} exceeds the maximum size of ${maxSize}MB`);
          return;
        }
        
        // Check file type if restrictions are set
        if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
          setError(`File ${file.name} has an unsupported format.`);
          return;
        }
        
        newFiles.push({
          id: `file-${Date.now()}-${file.name}`,
          name: file.name,
          type: file.type.split('/')[1].toUpperCase(),
          size: formatFileSize(file.size),
          url: URL.createObjectURL(file)
        });
      });
      
      if (newFiles.length > 0) {
        onAddFiles(newFiles);
      }
      
      // Reset input value to allow selecting the same file again
      event.target.value = '';
    }
  };
  
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    else return (bytes / 1048576).toFixed(1) + ' MB';
  };
  
  const getFileIcon = (fileType: string) => {
    const type = fileType.toLowerCase();
    if (type === 'pdf') return <FileType className="h-4 w-4 text-red-500" />;
    if (type === 'doc' || type === 'docx') return <FileType className="h-4 w-4 text-blue-500" />;
    if (type === 'xls' || type === 'xlsx') return <FileType className="h-4 w-4 text-green-500" />;
    if (type === 'jpg' || type === 'jpeg' || type === 'png') return <FileType className="h-4 w-4 text-purple-500" />;
    if (type === 'html') return <FileType className="h-4 w-4 text-orange-500" />;
    return <File className="h-4 w-4 text-gray-500" />;
  };
  
  return (
    <div className="relative">
      {/* File input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        className="hidden"
        multiple
        accept={allowedTypes.length > 0 ? allowedTypes.join(',') : undefined}
      />
      
      {/* Error message if any */}
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {/* File list */}
      {files.length > 0 ? (
        <div className="space-y-2">
          <div className="flex justify-end mb-2">
            <Button 
              onClick={() => fileInputRef.current?.click()}
              size="sm"
              variant="outline"
              className="text-sm"
            >
              <Upload className="h-3 w-3 mr-1" />
              Add More Files
            </Button>
          </div>
          {files.map((file) => (
            <div 
              key={file.id} 
              className="flex items-center justify-between p-3 border rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer"
              onClick={() => window.open(file.url, '_blank')}
            >
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0">
                  {getFileIcon(file.type)}
                </div>
                <div>
                  <p className="font-medium text-sm">{file.name}</p>
                  <div className="flex gap-2 items-center">
                    <Badge variant="outline" className="text-xs py-0 px-1">
                      {file.type}
                    </Badge>
                    <span className="text-xs text-gray-500">{file.size}</span>
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-gray-400 hover:text-red-500"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteFile(file.id);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center p-6 border border-dashed rounded-lg">
          <Paperclip className="h-8 w-8 mx-auto text-gray-400 mb-2" />
          <p className="text-sm font-medium">No files attached</p>
          <p className="text-xs text-gray-500 mb-2">Upload files to help achieve this objective</p>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3 w-3 mr-1" />
            Select Files
          </Button>
        </div>
      )}
    </div>
  );
} 