/**
 * StegaShare Global Store (Zustand)
 *
 * Manages all UI state for the embed and extract workflows.
 * Documents is now an array to support multi-file bundling (ZIP).
 *
 * Key design decisions:
 * - Password is reset whenever input files change to prevent stale credentials
 * - `documents` replaces the singular `document` field
 * - `isBundle` flag indicates a ZIP-bundled payload for the extract result display
 *
 * @author  StegaShare Contributors
 * @license MIT
 */

import { create } from 'zustand';
import { CapacityInfo, ExtractResult } from '@/hooks/usePlatform';

interface StegaState {
  // ── Input state ────────────────────────────────────────────────────────
  coverImage: File | null;
  documents: File[];          // Supports single or multiple files
  password: string;
  
  // ── Processing state ───────────────────────────────────────────────────
  isProcessing: boolean;
  progress: number;           // 0-100
  statusMessage: string;
  
  // ── Results ────────────────────────────────────────────────────────────
  capacity: CapacityInfo | null;
  embedResult: Uint8Array | null;
  extractResult: ExtractResult | null;
  error: string | null;

  // ── Actions ────────────────────────────────────────────────────────────
  setCoverImage: (file: File | null) => void;
  addDocuments: (files: File[]) => void;       // Append files to the list
  removeDocument: (index: number) => void;     // Remove a specific file
  clearDocuments: () => void;
  setPassword: (password: string) => void;
  setCapacity: (info: CapacityInfo | null) => void;
  startProcessing: (message: string) => void;
  stopProcessing: () => void;
  setProgress: (progress: number) => void;
  setResult: (result: Uint8Array | ExtractResult | null) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useStegaStore = create<StegaState>((set) => ({
  // ── Initial state ──────────────────────────────────────────────────────
  coverImage: null,
  documents: [],
  password: '',
  
  isProcessing: false,
  progress: 0,
  statusMessage: '',
  
  capacity: null,
  embedResult: null,
  extractResult: null,
  error: null,

  // ── Action implementations ─────────────────────────────────────────────

  // Reset password and capacity when carrier image changes
  setCoverImage: (file) => set({ coverImage: file, capacity: null, error: null, password: '' }),

  // Append new files, filtering out duplicates by name
  addDocuments: (files) => set((state) => {
    const existingNames = new Set(state.documents.map(f => f.name));
    const newFiles = files.filter(f => !existingNames.has(f.name));
    return { documents: [...state.documents, ...newFiles], capacity: null, error: null, password: '' };
  }),

  removeDocument: (index) => set((state) => ({
    documents: state.documents.filter((_, i) => i !== index),
    capacity: null,
    error: null,
    password: '',
  })),

  clearDocuments: () => set({ documents: [], capacity: null, error: null, password: '' }),

  setPassword: (password) => set({ password }),
  setCapacity: (info) => set({ capacity: info }),

  startProcessing: (message) => set({
    isProcessing: true,
    statusMessage: message,
    progress: 0,
    error: null,
  }),

  stopProcessing: () => set({ isProcessing: false, statusMessage: '' }),

  setProgress: (progress) => set({ progress }),

  setResult: (result) => {
    if (result instanceof Uint8Array) {
      set({ embedResult: result, extractResult: null });
    } else {
      set({ extractResult: result as ExtractResult, embedResult: null });
    }
  },

  setError: (error) => set({ error, isProcessing: false }),

  // Full reset on page navigation
  reset: () => set({
    coverImage: null,
    documents: [],
    password: '',
    isProcessing: false,
    progress: 0,
    statusMessage: '',
    capacity: null,
    embedResult: null,
    extractResult: null,
    error: null,
  }),
}));
