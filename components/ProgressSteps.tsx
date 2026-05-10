'use client';

import React from 'react';
import { Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Step {
  id: string;
  label: string;
}

interface ProgressStepsProps {
  steps: Step[];
  currentStepIndex: number;
  isProcessing: boolean;
  className?: string;
}

export function ProgressSteps({ steps, currentStepIndex, isProcessing, className }: ProgressStepsProps) {
  return (
    <div className={cn("w-full py-4", className)}>
      <div className="relative flex justify-between">
        {/* Connector Line */}
        <div className="absolute top-4 left-0 w-full h-[2px] bg-muted -z-10" />
        <div 
          className="absolute top-4 left-0 h-[2px] bg-primary transition-all duration-500 -z-10" 
          style={{ width: `${(currentStepIndex / (steps.length - 1)) * 100}%` }}
        />

        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;
          
          return (
            <div key={step.id} className="flex flex-col items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300",
                isCompleted 
                  ? "bg-primary border-primary text-primary-foreground shadow-[0_0_15px_rgba(var(--primary),0.3)]" 
                  : isCurrent 
                    ? "bg-background border-primary text-primary" 
                    : "bg-background border-muted text-muted-foreground"
              )}>
                {isCompleted ? (
                  <Check size={16} />
                ) : isCurrent && isProcessing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <span className="text-xs font-bold">{index + 1}</span>
                )}
              </div>
              <span className={cn(
                "text-[10px] uppercase tracking-tighter font-bold transition-colors duration-300",
                isCompleted || isCurrent ? "text-primary" : "text-muted-foreground"
              )}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
