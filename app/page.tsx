'use client';

/**
 * StegaShare — Home Page
 *
 * The marketing and entry-point page for the application.
 * Showcases features, security guarantees, and the technical architecture.
 *
 * @author  StegaShare Contributors
 * @license MIT
 */

import React, { useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Shield, Lock, Eye, ArrowRight, Cpu, Layers, Zap,
  FileImage, KeyRound, Download, CheckCircle, Github,
  Terminal, Globe, Smartphone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStegaStore } from '@/store/stegaStore';

// ─── Feature Cards ────────────────────────────────────────────────────────────

const features = [
  {
    icon: <Lock className="text-indigo-600" size={26} />,
    title: 'AES-256-GCM Encryption',
    description:
      'Every payload is encrypted using AES-256-GCM with authenticated encryption before embedding. PBKDF2 with 200,000 iterations derives the key from your password, making brute-force attacks infeasible.',
    badge: 'Military-Grade',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  },
  {
    icon: <Eye className="text-emerald-600" size={26} />,
    title: 'LSB Steganography',
    description:
      'Data is hidden by replacing the Least Significant Bit of each RGB pixel channel. The visual difference is indistinguishable to the human eye, making the carrier image an innocent-looking vessel.',
    badge: 'Undetectable',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  },
  {
    icon: <Shield className="text-violet-600" size={26} />,
    title: 'Zero-Knowledge Architecture',
    description:
      'All cryptographic operations happen entirely on your device — in the browser via WebAssembly or natively in the desktop app. No data ever leaves your machine. No servers. No logs.',
    badge: '100% Local',
    badgeColor: 'bg-violet-50 text-violet-700 border-violet-100',
  },
];

// ─── How It Works Steps ───────────────────────────────────────────────────────

const steps = [
  {
    number: '01',
    icon: <FileImage size={22} className="text-indigo-600" />,
    title: 'Choose your carrier',
    description: 'Upload any high-resolution PNG or JPG image. More pixels means more capacity to hide data.',
  },
  {
    number: '02',
    icon: <KeyRound size={22} className="text-indigo-600" />,
    title: 'Set an encryption key',
    description: 'Choose a strong password. Your file is compressed and encrypted before a single bit is written.',
  },
  {
    number: '03',
    icon: <Layers size={22} className="text-indigo-600" />,
    title: 'Embed & download',
    description: 'The Rust core weaves your encrypted payload into the carrier. Download your new stego-image.',
  },
  {
    number: '04',
    icon: <Download size={22} className="text-indigo-600" />,
    title: 'Extract anywhere',
    description: 'Use the Extract page with the same password to perfectly recover your original file.',
  },
];

// ─── Tech Stack ───────────────────────────────────────────────────────────────

const techStack = [
  { icon: <Terminal size={18} />, label: 'Rust Core', sub: 'AES-GCM · PBKDF2 · LSB' },
  { icon: <Cpu size={18} />, label: 'WebAssembly', sub: 'wasm-pack · wasm-bindgen' },
  { icon: <Globe size={18} />, label: 'Next.js 16', sub: 'React 19 · Turbopack' },
  { icon: <Smartphone size={18} />, label: 'Tauri v2', sub: 'Desktop · Mobile' },
  { icon: <Zap size={18} />, label: 'Zustand', sub: 'State Management' },
  { icon: <Shield size={18} />, label: 'shadcn/ui', sub: 'Component Library' },
];

// ─── Security Guarantees ──────────────────────────────────────────────────────

const guarantees = [
  'AES-256-GCM authenticated encryption',
  'PBKDF2-SHA256 with 200,000 iterations',
  'Deflate compression before encryption',
  'Cryptographically random 96-bit IV & salt',
  'GCM authentication tag prevents tampering',
  'Payload header integrity validation',
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const reset = useStegaStore((state) => state.reset);

  // Ensure a clean slate whenever the user returns to home
  useEffect(() => {
    reset();
  }, [reset]);

  return (
    <div className="flex flex-col min-h-screen bg-white text-slate-900">

      {/* ── Navigation ─────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 border-b border-slate-100 bg-white/80 backdrop-blur-lg">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-6xl">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200">
              <Shield size={18} className="text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">StegaShare</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/extract">
              <Button variant="ghost" size="sm" className="rounded-xl font-semibold text-slate-600 hover:text-indigo-600">
                Extract
              </Button>
            </Link>
            <Link href="https://github.com/parv68/StegaShare" target="_blank">
              <Button variant="ghost" size="sm" className="rounded-xl gap-2 font-semibold text-slate-600 hover:text-indigo-600">
                <Github size={16} />
                GitHub
              </Button>
            </Link>
            <Link href="/embed">
              <Button size="sm" className="rounded-xl font-bold gap-1.5 shadow-md shadow-indigo-200">
                Get Started
                <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-indigo-100/30 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-[400px] h-[400px] rounded-full bg-violet-100/20 blur-3xl" />
        </div>

        <div className="container relative z-10 mx-auto px-4 py-32 max-w-6xl">
          <div className="max-w-4xl mx-auto text-center space-y-8">

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-indigo-100 text-indigo-700 text-xs font-bold uppercase tracking-widest shadow-sm shadow-indigo-100"
            >
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              Open Source · MIT License · Rust-Powered
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="text-6xl sm:text-7xl font-black tracking-tight text-slate-900 leading-[1.08]"
            >
              Hide any file{' '}
              <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">
                inside an image.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed"
            >
              StegaShare embeds encrypted, compressed documents inside ordinary images using LSB steganography. Powered by a shared Rust core — runs on Web, Desktop, and Mobile.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
            >
              <Link href="/embed">
                <Button
                  size="lg"
                  className="h-14 px-10 rounded-2xl text-base font-bold gap-2.5 shadow-xl shadow-indigo-200 hover:scale-105 hover:shadow-indigo-300 transition-all duration-300"
                >
                  Start Hiding Files
                  <ArrowRight size={18} />
                </Button>
              </Link>
              <Link href="/extract">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-14 px-10 rounded-2xl text-base font-bold bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-indigo-200 hover:text-indigo-700 transition-all duration-300"
                >
                  Extract Hidden Data
                </Button>
              </Link>
            </motion.div>

            {/* Trust indicators */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex flex-wrap items-center justify-center gap-6 pt-6 text-xs font-semibold text-slate-400 uppercase tracking-wider"
            >
              {['No Server Uploads', 'No Accounts', 'No Tracking', 'MIT Licensed'].map((t) => (
                <span key={t} className="flex items-center gap-1.5">
                  <CheckCircle size={14} className="text-emerald-500" />
                  {t}
                </span>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Feature Cards ──────────────────────────────────────────────────── */}
      <section className="py-28 bg-white">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-4xl font-black tracking-tight text-slate-900">
              Security by design, not by obscurity
            </h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Every layer of StegaShare is built around a zero-trust model. Your secrets never travel over a wire.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12, duration: 0.5 }}
                className="group relative p-8 rounded-3xl border border-slate-100 bg-white hover:border-indigo-100 hover:shadow-xl hover:shadow-slate-100 transition-all duration-500"
              >
                <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  {f.icon}
                </div>
                <div className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border mb-4 ${f.badgeColor}`}>
                  {f.badge}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{f.title}</h3>
                <p className="text-slate-500 leading-relaxed text-sm">{f.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ───────────────────────────────────────────────────── */}
      <section className="py-28 bg-slate-50/60 border-y border-slate-100">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-4xl font-black tracking-tight text-slate-900">How it works</h2>
            <p className="text-lg text-slate-500">Four steps. Completely offline. Blazing fast.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative"
              >
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-7 left-[calc(100%+0.5rem)] w-8 border-t-2 border-dashed border-indigo-200 z-10" />
                )}
                <div className="p-6 rounded-2xl bg-white border border-slate-100 shadow-sm h-full space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                      {s.icon}
                    </div>
                    <span className="text-3xl font-black text-slate-100 select-none">{s.number}</span>
                  </div>
                  <h4 className="font-bold text-slate-900">{s.title}</h4>
                  <p className="text-sm text-slate-500 leading-relaxed">{s.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Security Guarantees ─────────────────────────────────────────────── */}
      <section className="py-28 bg-white">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <h2 className="text-4xl font-black tracking-tight text-slate-900">
                Cryptographic guarantees you can audit
              </h2>
              <p className="text-slate-500 leading-relaxed">
                The <code className="text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-lg text-sm font-bold">stega-core</code> Rust crate is the single source of truth for all cryptographic logic. It is shared across the WebAssembly web build and the native Tauri desktop build — meaning both targets are provably identical.
              </p>
              <ul className="space-y-3">
                {guarantees.map((g) => (
                  <li key={g} className="flex items-center gap-3 text-sm font-medium text-slate-700">
                    <CheckCircle size={18} className="text-emerald-500 shrink-0" />
                    {g}
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="rounded-3xl bg-slate-900 p-8 font-mono text-sm shadow-2xl shadow-slate-200 border border-slate-200"
            >
              <div className="flex items-center gap-2 mb-6">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-yellow-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
                <span className="ml-2 text-slate-500 text-xs">stega-core/src/pipeline.rs</span>
              </div>
              <pre className="text-slate-300 leading-loose whitespace-pre-wrap text-xs">
{`// 1. Compress the payload (Deflate)
let compressed = compressor::compress(doc)?;

// 2. Derive key via PBKDF2-SHA256
//    200,000 iterations + random salt
let key = encryptor::derive_key(
    password, &salt
);

// 3. Encrypt with AES-256-GCM
//    Produces ciphertext + auth tag
let ciphertext = encryptor::encrypt(
    &key, &compressed
)?;

// 4. Write LSB-encoded payload
//    into the carrier image pixels
embedder::embed(&image, &ciphertext)`}
              </pre>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Tech Stack ─────────────────────────────────────────────────────── */}
      <section className="py-20 bg-slate-50/60 border-t border-slate-100">
        <div className="container mx-auto px-4 max-w-6xl">
          <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-400 mb-10">Built with</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {techStack.map((t, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:border-indigo-100 hover:shadow-md transition-all"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                  {t.icon}
                </div>
                <span className="text-xs font-bold text-slate-800">{t.label}</span>
                <span className="text-[10px] text-slate-400 text-center font-medium leading-tight">{t.sub}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Call to Action ─────────────────────────────────────────────────── */}
      <section className="py-28 bg-white border-t border-slate-100">
        <div className="container mx-auto px-4 max-w-3xl text-center space-y-8">
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-5xl font-black tracking-tight text-slate-900"
          >
            Ready to hide your first file?
          </motion.h2>
          <p className="text-xl text-slate-500 leading-relaxed">
            No account. No upload. Just open the app and go. It works entirely in your browser.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link href="/embed">
              <Button
                size="lg"
                className="h-14 px-12 rounded-2xl text-base font-bold gap-2 shadow-xl shadow-indigo-200 hover:scale-105 transition-all duration-300"
              >
                Open Embed Tool
                <ArrowRight size={18} />
              </Button>
            </Link>
            <Link href="https://github.com/parv68/StegaShare" target="_blank">
              <Button
                size="lg"
                variant="outline"
                className="h-14 px-10 rounded-2xl text-base font-bold gap-2 border-slate-200 hover:border-slate-300 transition-all"
              >
                <Github size={18} />
                View on GitHub
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="border-t border-slate-100 py-10 bg-slate-50/50">
        <div className="container mx-auto px-4 max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <Shield size={16} className="text-indigo-500" />
            <span>StegaShare © {new Date().getFullYear()} — MIT License</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-400 font-medium">
            <Link href="/embed" className="hover:text-indigo-600 transition-colors">Embed</Link>
            <Link href="/extract" className="hover:text-indigo-600 transition-colors">Extract</Link>
            <Link href="https://github.com/parv68/StegaShare" target="_blank" className="hover:text-indigo-600 transition-colors">GitHub</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
