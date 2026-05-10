'use client';

/**
 * StegaShare — Embed Page
 *
 * Guided 3-step workflow for hiding an encrypted document inside a carrier image.
 *
 * Step 1 → Upload cover image + secret document (shows live capacity analysis)
 * Step 2 → Define an encryption password (strength meter via zxcvbn)
 * Step 3 → Trigger the Rust/WASM pipeline and download the stego-image
 *
 * Platform detection is handled transparently by `usePlatform`:
 *  - Browser  → WebAssembly (stega-core-wasm)
 *  - Desktop  → Tauri IPC   (stega-core via src-tauri)
 *
 * @author  StegaShare Contributors
 * @license MIT
 */

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useStegaStore } from '@/store/stegaStore';
import { useStega } from '@/hooks/useStega';
import { FileDropzone } from '@/components/FileDropzone';
import { CapacityBar } from '@/components/CapacityBar';
import { PasswordInput } from '@/components/PasswordInput';
import { ProgressSteps } from '@/components/ProgressSteps';
import { DownloadCard } from '@/components/DownloadCard';
import { Button } from '@/components/ui/button';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import {
  Shield, FileUp, Sparkles, ChevronLeft, Info,
  Lock, CheckCircle, Layers,
} from 'lucide-react';
import Link from 'next/link';

// ─── Step labels for the progress indicator ────────────────────────────────

const STEPS = [
  { id: 'files',    label: 'Files',      icon: <FileUp size={14} /> },
  { id: 'security', label: 'Security',   icon: <Lock size={14} /> },
  { id: 'embed',    label: 'Embed',      icon: <Layers size={14} /> },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function EmbedPage() {
  const store = useStegaStore();
  const { handleEmbed, checkCapacity } = useStega();

  // Reset all form state whenever the user enters this page
  // Prevents stale files / passwords from a previous session
  useEffect(() => {
    store.reset();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-run the capacity check whenever both files are present
  useEffect(() => {
    if (store.coverImage && store.document) {
      checkCapacity();
    }
  }, [store.coverImage, store.document]); // eslint-disable-line react-hooks/exhaustive-deps

  // Derive the current step index for the progress indicator
  const currentStep =
    !store.coverImage || !store.document ? 0
    : !store.password ? 1
    : 2;

  // The Embed button is only active when all required fields are filled
  const canProcess = !!(store.coverImage && store.document && store.password);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="container max-w-2xl px-4 py-12 mx-auto">

        {/* ── Back navigation ──────────────────────────────────────────────── */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-colors mb-10 group"
        >
          <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back to Dashboard
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-8"
        >
          {/* ── Page header ──────────────────────────────────────────────── */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200">
                <Shield size={20} className="text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-black tracking-tight text-slate-900">
                  Secure Embedding
                </h1>
                <p className="text-sm text-slate-500 font-medium">
                  AES-256-GCM · PBKDF2 · LSB Steganography
                </p>
              </div>
            </div>
            <p className="text-slate-500 leading-relaxed">
              Upload a carrier image and a secret document. StegaShare will compress, encrypt, and weave your document into the image pixels invisibly.
            </p>
          </div>

          {/* ── Progress indicator ────────────────────────────────────────── */}
          <ProgressSteps
            steps={STEPS}
            currentStepIndex={currentStep}
            isProcessing={store.isProcessing}
          />

          <div className="grid gap-6">

            {/* ── Step 1: File Selection ─────────────────────────────────── */}
            <Card className="border-slate-200 shadow-sm bg-white">
              <CardHeader className="pb-3 border-b border-slate-50">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg font-bold flex items-center gap-2.5 text-slate-800">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                      <FileUp className="text-indigo-600" size={16} />
                    </div>
                    Select Files
                  </CardTitle>
                  <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-1 rounded-full uppercase tracking-widest">
                    Step 1
                  </span>
                </div>
                <CardDescription className="ml-[2.75rem]">
                  Choose the image that will carry your secret and the document to hide.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                {/* Cover image dropzone */}
                <FileDropzone
                  label="Carrier Image"
                  description="PNG or JPEG recommended. Higher resolution = more capacity."
                  accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.avif'] }}
                  selectedFile={store.coverImage}
                  onFileSelect={store.setCoverImage}
                />

                {/* Secret document dropzone */}
                <FileDropzone
                  label="Secret Document"
                  description="Any file type (PDF, DOCX, ZIP, MP3, …)"
                  selectedFile={store.document}
                  onFileSelect={store.setDocument}
                />

                {/* Live capacity analysis */}
                <CapacityBar
                  info={store.capacity}
                  loading={!store.capacity && !!(store.coverImage && store.document)}
                />
              </CardContent>
            </Card>

            {/* ── Step 2: Password (appears after files are chosen) ─────── */}
            {store.coverImage && store.document && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="border-slate-200 shadow-sm bg-white">
                  <CardHeader className="pb-3 border-b border-slate-50">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg font-bold flex items-center gap-2.5 text-slate-800">
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                          <Shield className="text-emerald-600" size={16} />
                        </div>
                        Encryption Password
                      </CardTitle>
                      <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-full uppercase tracking-widest">
                        Step 2
                      </span>
                    </div>
                    <CardDescription className="ml-[2.75rem]">
                      Your file is encrypted with AES-256-GCM before embedding. You'll need this password to extract it.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-5 space-y-4">
                    <PasswordInput
                      value={store.password}
                      onChange={store.setPassword}
                      showStrength={true}
                    />

                    {/* Reminder pill */}
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-100">
                      <Info size={15} className="text-amber-600 mt-0.5 shrink-0" />
                      <p className="text-xs font-medium text-amber-700 leading-relaxed">
                        <strong>Remember this password.</strong> It is not stored anywhere. Without it, the embedded file cannot be recovered — not even by StegaShare.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* ── Step 3: Embed action or result ───────────────────────── */}
            {store.embedResult ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <DownloadCard data={store.embedResult} onDownload={() => {}} type="embed" />
              </motion.div>
            ) : (
              <div className="space-y-3">
                <Button
                  size="lg"
                  disabled={!canProcess || store.isProcessing}
                  onClick={handleEmbed}
                  className="w-full h-14 rounded-2xl text-base font-bold gap-2.5 shadow-xl shadow-indigo-200 hover:shadow-indigo-300 hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 disabled:opacity-50 disabled:scale-100 disabled:shadow-none"
                >
                  {store.isProcessing ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      {store.statusMessage || 'Processing…'}
                    </span>
                  ) : (
                    <>
                      <Sparkles size={20} />
                      Hide Securely
                    </>
                  )}
                </Button>

                {/* Progress bar during embedding */}
                {store.isProcessing && (
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${store.progress}%` }}
                      transition={{ ease: 'easeOut' }}
                      className="h-full bg-indigo-500 rounded-full"
                    />
                  </div>
                )}
              </div>
            )}

            {/* ── Error display ─────────────────────────────────────────── */}
            {store.error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-3 p-4 rounded-2xl bg-red-50 border border-red-100"
              >
                <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-white text-xs font-black">!</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-red-700">Embedding Failed</p>
                  <p className="text-xs text-red-600 mt-0.5 leading-relaxed">{store.error}</p>
                </div>
              </motion.div>
            )}

            {/* ── Security summary ─────────────────────────────────────── */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { icon: <Lock size={14} />, label: 'AES-256-GCM' },
                { icon: <Shield size={14} />, label: 'PBKDF2 · 200k iter' },
                { icon: <CheckCircle size={14} />, label: 'Local Only' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="text-indigo-500">{item.icon}</div>
                  <span className="text-[10px] font-bold text-slate-500 text-center leading-tight">{item.label}</span>
                </div>
              ))}
            </div>

          </div>
        </motion.div>
      </div>
    </div>
  );
}
