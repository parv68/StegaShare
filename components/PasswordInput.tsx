'use client';

import React, { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff, Lock, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import zxcvbn from 'zxcvbn';
import { cn } from '@/lib/utils';

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  showStrength?: boolean;
}

export function PasswordInput({ 
  value, 
  onChange, 
  placeholder, 
  className,
  showStrength = true 
}: PasswordInputProps) {
  const [show, setShow] = useState(false);

  const result = useMemo(() => {
    if (!value || !showStrength) return null;
    return zxcvbn(value);
  }, [value, showStrength]);

  const strength = result ? result.score : 0;
  
  const getStrengthColor = (score: number) => {
    switch (score) {
      case 0: return "bg-red-500";
      case 1: return "bg-orange-500";
      case 2: return "bg-yellow-500";
      case 3: return "bg-blue-500";
      case 4: return "bg-emerald-500";
      default: return "bg-slate-200";
    }
  };

  const getStrengthLabel = (score: number) => {
    switch (score) {
      case 0: return "Very Weak";
      case 1: return "Weak";
      case 2: return "Fair";
      case 3: return "Strong";
      case 4: return "Very Strong";
      default: return "";
    }
  };

  return (
    <div className={cn("space-y-2.5", className)}>
      <label className="text-sm font-semibold text-slate-700 mb-1.5 block">
        {showStrength ? "Create Password" : "Enter Extraction Password"}
      </label>
      <div className="relative group">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none">
          <Lock size={18} />
        </div>
        <Input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || (showStrength ? "Define secure password..." : "The password used during embedding")}
          className="pl-12 pr-12 h-12 bg-white border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-200 rounded-2xl shadow-sm font-medium"
        />
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 text-slate-400 hover:text-slate-600 hover:bg-slate-100/50 rounded-xl"
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </Button>
      </div>

      {(value && showStrength) && (
        <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-300">
          <div className="flex justify-between items-center px-1">
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 flex items-center gap-1.5">
              {strength < 2 ? <ShieldAlert size={12} className="text-red-500" /> : strength < 4 ? <Shield size={12} className="text-indigo-500" /> : <ShieldCheck size={12} className="text-emerald-500" />}
              Strength: <span className={cn("font-black", strength < 2 ? "text-red-500" : strength < 4 ? "text-indigo-500" : "text-emerald-500")}>{getStrengthLabel(strength)}</span>
            </span>
          </div>
          <div className="flex gap-1.5 h-1.5 w-full rounded-full overflow-hidden bg-slate-100 px-0.5 py-[1px]">
            {[0, 1, 2, 3].map((step) => (
              <div
                key={step}
                className={cn(
                  "h-full flex-1 rounded-full transition-all duration-700 ease-out",
                  strength > step ? getStrengthColor(strength) : "bg-transparent"
                )}
              />
            ))}
          </div>
          {result?.feedback.warning && (
            <p className="text-[10px] text-amber-600 font-bold px-1 flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-amber-500 shrink-0" />
              {result.feedback.warning}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
