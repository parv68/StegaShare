'use client';

/**
 * StegaShare — Extract Page
 *
 * Two-step workflow for recovering an encrypted document from a stego-image.
 *
 * Step 1 → Upload the stego-image (a PNG downloaded from the Embed page)
 * Step 2 → Enter the decryption password used during embedding
 * Step 3 → The Rust/WASM pipeline extracts, decrypts, decompresses, and
 *           auto-downloads the recovered file
 *
 * Notes:
 *  - Only PNG images are accepted (StegaShare always outputs PNG to preserve LSB data)
 *  - The password field intentionally has NO strength meter — you're matching
 *    an existing password, not creating a new one
 *  - Wrong password → AES-GCM authentication tag failure → clear error message
 *
 * @author  StegaShare Contributors
 * @license MIT
 */

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useStegaStore } from '@/store/stegaStore';
import { useStega } from '@/hooks/useStega';
import { FileDropzone } from '@/components/FileDropzone';
import { PasswordInput } from '@/components/PasswordInput';
import { ProgressSteps } from '@/components/ProgressSteps';
import { DownloadCard } from '@/components/DownloadCard';
import { Button } from '@/components/ui/button';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import {
  Shield, FileSearch, Sparkles, ChevronLeft, Info,
  KeyRound, Download, Unlock,
} from 'lucide-react';
import Link from 'next/link';

// ─── Step labels for the progress indicator ────────────────────────────────

const STEPS = [
  { id: 'upload',   label: 'Upload',    icon: <FileSearch size={14} /> },
  { id: 'auth',     label: 'Verify',    icon: <KeyRound size={14} /> },
  { id: 'extract',  label: 'Extract',   icon: <Download size={14} /> },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function ExtractPage() {
  const store = useStegaStore();
  const { handleExtract } = useStega();

  // Reset all form state on page entry
  useEffect(() => {
    store.reset();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Derive the current step index for the progress indicator
  const currentStep = !store.coverImage ? 0 : !store.password ? 1 : 2;

  // The Extract button requires an image and a password
  const canProcess = !!(store.coverImage && store.password);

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
              <div className="w-10 h-10 rounded-2xl bg-violet-600 flex items-center justify-center shadow-lg shadow-violet-200">
                <Unlock size={20} className="text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-black tracking-tight text-slate-900">
                  Secure Extraction
                </h1>
                <p className="text-sm text-slate-500 font-medium">
                  AES-256-GCM Decrypt · PBKDF2 Auth · LSB Decode
                </p>
              </div>
            </div>
            <p className="text-slate-500 leading-relaxed">
              Upload the stego-image you received and enter the matching password to perfectly recover the hidden document.
            </p>
          </div>

          {/* ── Progress indicator ────────────────────────────────────────── */}
          <ProgressSteps
            steps={STEPS}
            currentStepIndex={currentStep}
            isProcessing={store.isProcessing}
          />

          <div className="grid gap-6">

            {/* ── Step 1: Upload stego-image ────────────────────────────── */}
            <Card className="border-slate-200 shadow-sm bg-white">
              <CardHeader className="pb-3 border-b border-slate-50">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg font-bold flex items-center gap-2.5 text-slate-800">
                    <div className="w-8 h-8 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center">
                      <FileSearch className="text-violet-600" size={16} />
                    </div>
                    Upload Carrier Image
                  </CardTitle>
                  <span className="text-[10px] font-black text-violet-600 bg-violet-50 border border-violet-100 px-2 py-1 rounded-full uppercase tracking-widest">
                    Step 1
                  </span>
                </div>
                <CardDescription className="ml-[2.75rem]">
                  Upload the PNG stego-image that was downloaded from the Embed tool.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                {/* Only accept PNG — StegaShare always embeds into PNG to preserve LSB bits */}
                <FileDropzone
                  label="Stego Image (PNG only)"
                  description="Must be an unmodified PNG output from the Embed tool."
                  accept={{ 'image/png': ['.png'] }}
                  selectedFile={store.coverImage}
                  onFileSelect={store.setCoverImage}
                />

                {/* PNG-only explanation */}
                <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-50 border border-blue-100">
                  <Info size={15} className="text-blue-500 mt-0.5 shrink-0" />
                  <p className="text-xs font-medium text-blue-700 leading-relaxed">
                    StegaShare always saves stego-images as <strong>PNG</strong> (lossless). JPEG compression destroys LSB data and makes extraction impossible.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* ── Step 2: Authentication (appears after image upload) ───── */}
            {store.coverImage && (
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
                        Decryption Password
                      </CardTitle>
                      <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-full uppercase tracking-widest">
                        Step 2
                      </span>
                    </div>
                    <CardDescription className="ml-[2.75rem]">
                      Enter the exact password that was used when embedding. It is used to derive the AES key.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-5 space-y-4">
                    {/*
                     * showStrength={false} — on the Extract page the user is
                     * MATCHING a known password, not creating a new secure one.
                     * Showing a strength meter here would be confusing.
                     */}
                    <PasswordInput
                      value={store.password}
                      onChange={store.setPassword}
                      showStrength={false}
                      placeholder="The password set during embedding…"
                    />
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* ── Step 3: Result card or Extract button ────────────────── */}
            {store.extractResult ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <DownloadCard data={store.extractResult} onDownload={() => {}} type="extract" />
              </motion.div>
            ) : (
              <div className="space-y-3">
                <Button
                  size="lg"
                  disabled={!canProcess || store.isProcessing}
                  onClick={handleExtract}
                  className="w-full h-14 rounded-2xl text-base font-bold gap-2.5 shadow-xl shadow-violet-200 hover:shadow-violet-300 bg-violet-600 hover:bg-violet-700 hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 disabled:opacity-50 disabled:scale-100 disabled:shadow-none"
                >
                  {store.isProcessing ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      {store.statusMessage || 'Decrypting…'}
                    </span>
                  ) : (
                    <>
                      <Sparkles size={20} />
                      Decrypt &amp; Extract
                    </>
                  )}
                </Button>

                {/* Progress bar during extraction */}
                {store.isProcessing && (
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${store.progress}%` }}
                      transition={{ ease: 'easeOut' }}
                      className="h-full bg-violet-500 rounded-full"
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
                  <p className="text-sm font-bold text-red-700">Extraction Failed</p>
                  <p className="text-xs text-red-600 mt-0.5 leading-relaxed">{store.error}</p>
                </div>
              </motion.div>
            )}

            {/* ── Security summary ─────────────────────────────────────── */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                { label: 'GCM Auth Tag', sub: 'Wrong password = instant failure' },
                { label: 'Local Only', sub: 'Zero server contact' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <span className="text-xs font-bold text-slate-700 block">{item.label}</span>
                  <span className="text-[10px] text-slate-400 font-medium">{item.sub}</span>
                </div>
              ))}
            </div>

          </div>
        </motion.div>
      </div>
    </div>
  );
}
