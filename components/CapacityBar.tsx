'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CapacityInfo } from '@/hooks/usePlatform';
import { formatBytes } from '@/lib/utils';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CapacityBarProps {
  info: CapacityInfo | null;
  loading?: boolean;
}

export function CapacityBar({ info, loading }: CapacityBarProps) {
  if (loading) {
    return (
      <div className="w-full space-y-2 animate-pulse pt-2">
        <div className="h-4 w-32 bg-slate-100 rounded" />
        <div className="h-2 w-full bg-slate-100 rounded-full" />
      </div>
    );
  }

  if (!info) return null;

  const isOver = !info.fits;
  const colorClass = isOver ? "bg-red-500" : "bg-indigo-600";
  const bgClass = isOver ? "bg-red-50" : "bg-indigo-50";
  const textClass = isOver ? "text-red-700" : "text-indigo-700";
  const borderClass = isOver ? "border-red-100" : "border-indigo-100";

  return (
    <motion.div 
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className={cn("w-full space-y-4 pt-4 border-t border-slate-100 mt-2")}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-800">Capacity Analysis</span>
          <div className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1", bgClass, textClass, "border", borderClass)}>
            {isOver ? (
              <><AlertCircle size={10} /> Warning: Too Large</>
            ) : (
              <><CheckCircle2 size={10} /> Safe</>
            )}
          </div>
        </div>
        <span className={cn("text-xs font-bold", textClass)}>
          {info.usage_percent.toFixed(1)}%
        </span>
      </div>

      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden shadow-inner">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(info.usage_percent, 100)}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={cn("h-full rounded-full shadow-sm", colorClass)}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Max Capacity</p>
          <p className="text-sm font-bold text-slate-700">{formatBytes(info.available_bytes)}</p>
        </div>
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-right">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Compressed Size</p>
          <p className="text-sm font-bold text-slate-700">{formatBytes(info.compressed_doc_size)}</p>
        </div>
      </div>

      {isOver && (
        <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-xl border border-amber-100 text-amber-800">
          <Info size={16} className="mt-0.5 shrink-0" />
          <p className="text-xs font-medium leading-relaxed">
            The secret document exceeds 100% capacity. While you can still proceed, the image quality will be degraded and data extraction may be unreliable.
          </p>
        </div>
      )}
    </motion.div>
  );
}
