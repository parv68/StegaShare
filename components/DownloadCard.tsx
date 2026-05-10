'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, File as FileIcon, Share2, CheckCircle2 } from 'lucide-react';
import { formatBytes } from '@/lib/utils';
import { ExtractResult } from '@/hooks/usePlatform';
import { motion } from 'framer-motion';

interface DownloadCardProps {
  data: Uint8Array | ExtractResult | null;
  onDownload: () => void;
  type: 'embed' | 'extract';
}

export function DownloadCard({ data, onDownload, type }: DownloadCardProps) {
  if (!data) return null;

  const name = type === 'embed' ? 'stego_output.png' : (data as ExtractResult).filename;
  const size = type === 'embed' ? (data as Uint8Array).length : (data as ExtractResult).original_size;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, type: 'spring', bounce: 0.4 }}
    >
      <Card className="border-2 border-primary/20 bg-primary/5 shadow-lg overflow-hidden relative group">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-50 pointer-events-none" />
        
        <CardContent className="p-6 relative">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/20 flex items-center justify-center text-primary shadow-inner">
              <FileIcon size={30} />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-bold truncate block">{name}</span>
                <CheckCircle2 size={14} className="text-primary shrink-0" />
              </div>
              <p className="text-xs text-muted-foreground font-medium">
                {formatBytes(size)} · {type === 'embed' ? 'PNG Image' : 'Decrypted File'}
              </p>
            </div>

            <Button 
              size="lg" 
              className="rounded-xl px-6 gap-2 group-hover:scale-105 transition-transform shadow-md"
              onClick={onDownload}
            >
              <Download size={18} />
              Download
            </Button>
          </div>

          <div className="mt-4 pt-4 border-t border-primary/10 flex justify-between items-center">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold italic">
              {type === 'embed' ? 'Ready to share securely' : 'Original file recovered'}
            </p>
            <Button variant="ghost" size="sm" className="h-8 text-xs gap-1.5 text-muted-foreground hover:text-primary">
              <Share2 size={14} />
              Share
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
