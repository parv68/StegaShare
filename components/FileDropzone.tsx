'use client';

import React, { useCallback, useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, File as FileIcon, X, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { formatBytes } from '@/lib/utils';

interface FileDropzoneProps {
  onFileSelect: (file: File | null) => void;
  accept?: Record<string, string[]>;
  label: string;
  description?: string;
  selectedFile: File | null;
  className?: string;
}

export function FileDropzone({
  onFileSelect,
  accept,
  label,
  description,
  selectedFile,
  className
}: FileDropzoneProps) {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreview(null);
    }
  }, [selectedFile]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0] || null;
    onFileSelect(file);

    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setPreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }
  }, [onFileSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    multiple: false
  });

  const removeFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFileSelect(null);
    setPreview(null);
  };

  return (
    <div className={cn("w-full", className)}>
      <label className="text-sm font-semibold text-slate-700 mb-2 block">{label}</label>
      
      <div
        {...getRootProps()}
        className={cn(
          "relative group cursor-pointer border-2 border-dashed rounded-2xl transition-all duration-300 ease-in-out min-h-[140px] flex flex-col items-center justify-center p-6 text-center bg-slate-50/50",
          isDragActive ? "border-indigo-500 bg-indigo-50/50" : "border-slate-200 hover:border-indigo-400 hover:bg-white",
          selectedFile ? "border-indigo-200 bg-indigo-50/30 border-solid" : ""
        )}
      >
        <input {...getInputProps()} />

        {selectedFile ? (
          <div className="w-full flex flex-col items-center gap-3">
            {preview ? (
              <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-indigo-100 shadow-sm animate-in zoom-in-95 duration-300">
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 animate-in zoom-in-95 duration-300">
                <FileIcon size={28} />
              </div>
            )}
            
            <div className="flex flex-col items-center">
              <span className="text-sm font-semibold text-slate-800 max-w-[200px] truncate">{selectedFile.name}</span>
              <span className="text-xs text-slate-500 font-medium">{formatBytes(selectedFile.size)}</span>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/80 backdrop-blur-sm border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all"
              onClick={removeFile}
            >
              <X size={16} />
            </Button>
          </div>
        ) : (
          <>
            <div className={cn(
              "mb-4 p-4 rounded-2xl bg-white shadow-sm border border-slate-100 transition-all duration-300 group-hover:scale-110 group-hover:shadow-md",
              isDragActive ? "scale-110 border-indigo-200 text-indigo-600 shadow-indigo-100" : "text-slate-400"
            )}>
              {accept && accept['image/*'] ? <ImageIcon size={32} /> : <Upload size={32} />}
            </div>
            <p className="text-sm font-semibold text-slate-700">
              {isDragActive ? "Drop to upload" : "Drop your carrier image here"}
            </p>
            {description && (
              <p className="text-xs text-slate-400 mt-1 font-medium">{description}</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
