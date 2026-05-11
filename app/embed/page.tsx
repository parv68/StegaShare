'use client';

/**
 * StegaShare — Embed Page
 *
 * Guided 3-step workflow for hiding one or more encrypted documents inside a carrier image.
 * Multiple files are bundled into a ZIP archive before encryption and embedding.
 *
 * @author  StegaShare Contributors
 * @license MIT
 */

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  Lock, CheckCircle, Layers, X, FileText, Plus,
  AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';
import { formatBytes } from '@/lib/utils';

const STEPS = [
  { id: 'files',    label: 'Files',    icon: <FileUp size={14} /> },
  { id: 'security', label: 'Security', icon: <Lock size={14} /> },
  { id: 'embed',    label: 'Embed',    icon: <Layers size={14} /> },
];

export default function EmbedPage() {
  const store = useStegaStore();
  const { handleEmbed, checkCapacity } = useStega();

  useEffect(() => {
    store.reset();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (store.coverImage && store.documents.length > 0) {
      checkCapacity();
    }
  }, [store.coverImage, store.documents]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasFiles = store.documents.length > 0;
  const currentStep = !store.coverImage || !hasFiles ? 0 : !store.password ? 1 : 2;
  const canProcess = !!(store.coverImage && hasFiles && store.password);

  const totalDocSize = store.documents.reduce((acc, f) => acc + f.size, 0);

  const handleAddFiles = (file: File | null) => {
    if (file) store.addDocuments([file]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="container max-w-2xl px-4 py-12 mx-auto">

        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-colors mb-10 group">
          <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back to Dashboard
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-8"
        >
          {/* ── Page header ─────────────────────────────────────────── */}
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200">
              <Shield size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight text-slate-900">Secure Embedding</h1>
              <p className="text-sm text-slate-500 font-medium">AES-256-GCM · PBKDF2 · LSB Steganography</p>
            </div>
          </div>

          <ProgressSteps steps={STEPS} currentStepIndex={currentStep} isProcessing={store.isProcessing} />

          <div className="grid gap-6">

            {/* ── Step 1: Files ─────────────────────────────────────── */}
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
                  Choose a carrier image, then add one or more secret files to hide.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">

                {/* Carrier image */}
                <FileDropzone
                  label="Carrier Image"
                  description="PNG or JPEG. Higher resolution = more hiding capacity."
                  accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.avif'] }}
                  selectedFile={store.coverImage}
                  onFileSelect={store.setCoverImage}
                />

                {/* Multi-file document area */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-700">
                      Secret Files
                      {store.documents.length > 0 && (
                        <span className="ml-2 text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                          {store.documents.length} file{store.documents.length > 1 ? 's' : ''} · {formatBytes(totalDocSize)}
                        </span>
                      )}
                    </label>
                    {store.documents.length > 0 && (
                      <button
                        onClick={store.clearDocuments}
                        className="text-xs font-semibold text-red-500 hover:text-red-700 transition-colors"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  {/* Existing files list */}
                  <AnimatePresence>
                    {store.documents.map((file, idx) => (
                      <motion.div
                        key={`${file.name}-${idx}`}
                        initial={{ opacity: 0, height: 0, y: -8 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center gap-3 p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 group"
                      >
                        <div className="w-9 h-9 rounded-xl bg-white border border-indigo-100 flex items-center justify-center shrink-0">
                          <FileText size={16} className="text-indigo-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">{file.name}</p>
                          <p className="text-xs text-slate-400 font-medium">{formatBytes(file.size)}</p>
                        </div>
                        <button
                          onClick={() => store.removeDocument(idx)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"
                        >
                          <X size={14} />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* Add files dropzone */}
                  <FileDropzone
                    label=""
                    description={store.documents.length > 0 ? "Drop more files to add to the bundle" : "Any file type (PDF, DOCX, ZIP, MP3, …)"}
                    selectedFile={null}
                    onFileSelect={handleAddFiles}
                    showLabel={false}
                    addMode={store.documents.length > 0}
                  />

                  {store.documents.length > 1 && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-indigo-50 border border-indigo-100">
                      <Plus size={13} className="text-indigo-500 shrink-0" />
                      <p className="text-xs font-medium text-indigo-700">
                        {store.documents.length} files will be bundled into a single encrypted ZIP before embedding.
                      </p>
                    </div>
                  )}
                </div>

                {/* Capacity bar */}
                <CapacityBar
                  info={store.capacity}
                  loading={!store.capacity && !!(store.coverImage && hasFiles)}
                />
              </CardContent>
            </Card>

            {/* ── Step 2: Password ──────────────────────────────────── */}
            {store.coverImage && hasFiles && (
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
                      Your files will be encrypted with AES-256-GCM before embedding.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-5 space-y-4">
                    <PasswordInput
                      value={store.password}
                      onChange={store.setPassword}
                      showStrength={true}
                    />
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-100">
                      <Info size={15} className="text-amber-600 mt-0.5 shrink-0" />
                      <p className="text-xs font-medium text-amber-700 leading-relaxed">
                        <strong>Remember this password.</strong> It is never stored. Without it, your files cannot be recovered.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* ── Image noise warning for large files ───────────────── */}
            {store.capacity && !store.capacity.fits && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-3 p-4 rounded-2xl bg-orange-50 border border-orange-100"
              >
                <AlertTriangle size={18} className="text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-orange-800">Large File Warning</p>
                  <p className="text-xs text-orange-700 mt-0.5 leading-relaxed">
                    Your file exceeds the 1-bit LSB capacity of this image. StegaShare will automatically use higher bit-depth embedding (up to 8 bits per channel). This means the stego-image will have visible noise — for best results, use a larger carrier image.
                  </p>
                </div>
              </motion.div>
            )}

            {/* ── Action / Result ───────────────────────────────────── */}
            {store.embedResult ? (
              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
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
                      {store.documents.length > 1 ? `Bundle & Hide ${store.documents.length} Files` : 'Hide Securely'}
                    </>
                  )}
                </Button>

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

            {/* Error display */}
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

            {/* Security footer pills */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { icon: <Lock size={14} />, label: 'AES-256-GCM' },
                { icon: <Shield size={14} />, label: 'PBKDF2 · 200k' },
                { icon: <CheckCircle size={14} />, label: 'Local Only' },
              ].map((item) => (
                <div key={item.label} className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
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
