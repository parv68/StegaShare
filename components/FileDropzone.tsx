'use client';

/**
 * FileDropzone
 *
 * Reusable drag-and-drop file input with image preview.
 * Supports both single-file mode (default) and "add-more" mode for multi-file bundles.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, File as FileIcon, X, Image as ImageIcon, Plus } from 'lucide-react';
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
  showLabel?: boolean;
  /** In add-mode, the dropzone doesn't show a selected-file preview—it always shows the upload prompt */
  addMode?: boolean;
}

export function FileDropzone({
  onFileSelect,
  accept,
  label,
  description,
  selectedFile,
  className,
  showLabel = true,
  addMode = false,
}: FileDropzoneProps) {
  const [preview, setPreview] = useState<string | null>(null);

  // Reset preview when file is cleared externally
  useEffect(() => {
    if (!selectedFile) setPreview(null);
  }, [selectedFile]);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0] || null;
      onFileSelect(file);

      if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => setPreview(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        setPreview(null);
      }
    },
    [onFileSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    multiple: false,
  });

  const removeFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFileSelect(null);
    setPreview(null);
  };

  // In "add mode", always show the compact upload prompt
  if (addMode) {
    return (
      <div
        {...getRootProps()}
        className={cn(
          'cursor-pointer border-2 border-dashed rounded-2xl transition-all duration-300 flex items-center gap-3 px-4 py-3',
          isDragActive
            ? 'border-indigo-500 bg-indigo-50/60'
            : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50/50'
        )}
      >
        <input {...getInputProps()} />
        <div className={cn(
          'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors',
          isDragActive ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'
        )}>
          <Plus size={16} />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-700">
            {isDragActive ? 'Drop to add' : 'Add more files'}
          </p>
          <p className="text-xs text-slate-400">{description}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('w-full', className)}>
      {showLabel && label && (
        <label className="text-sm font-semibold text-slate-700 mb-2 block">{label}</label>
      )}

      <div
        {...getRootProps()}
        className={cn(
          'relative group cursor-pointer border-2 border-dashed rounded-2xl transition-all duration-300 ease-in-out min-h-[140px] flex flex-col items-center justify-center p-6 text-center bg-slate-50/50',
          isDragActive
            ? 'border-indigo-500 bg-indigo-50/50'
            : 'border-slate-200 hover:border-indigo-400 hover:bg-white',
          selectedFile && !addMode
            ? 'border-indigo-200 bg-indigo-50/30 border-solid'
            : ''
        )}
      >
        <input {...getInputProps()} />

        {selectedFile && !addMode ? (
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
              <span className="text-sm font-semibold text-slate-800 max-w-[200px] truncate">
                {selectedFile.name}
              </span>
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
            <div
              className={cn(
                'mb-4 p-4 rounded-2xl bg-white shadow-sm border border-slate-100 transition-all duration-300 group-hover:scale-110 group-hover:shadow-md',
                isDragActive ? 'scale-110 border-indigo-200 text-indigo-600 shadow-indigo-100' : 'text-slate-400'
              )}
            >
              {accept && accept['image/*'] ? <ImageIcon size={32} /> : <Upload size={32} />}
            </div>
            <p className="text-sm font-semibold text-slate-700">
              {isDragActive ? 'Drop to upload' : label || 'Click or drag file here'}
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
