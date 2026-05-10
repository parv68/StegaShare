import { create } from 'zustand';
import { CapacityInfo, ExtractResult } from '@/hooks/usePlatform';

interface StegaState {
  // Input state
  coverImage: File | null;
  document: File | null;
  password: string;
  
  // Processing state
  isProcessing: boolean;
  progress: number; // 0-100
  statusMessage: string;
  
  // Results
  capacity: CapacityInfo | null;
  embedResult: Uint8Array | null;
  extractResult: ExtractResult | null;
  error: string | null;

  // Actions
  setCoverImage: (file: File | null) => void;
  setDocument: (file: File | null) => void;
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
  coverImage: null,
  document: null,
  password: '',
  
  isProcessing: false,
  progress: 0,
  statusMessage: '',
  
  capacity: null,
  embedResult: null,
  extractResult: null,
  error: null,

  setCoverImage: (file) => set({ coverImage: file, capacity: null, error: null, password: '' }),
  setDocument: (file) => set({ document: file, capacity: null, error: null, password: '' }),
  setPassword: (password) => set({ password }),
  setCapacity: (info) => set({ capacity: info }),
  startProcessing: (message) => set({ isProcessing: true, statusMessage: message, progress: 0, error: null }),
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
  reset: () => set({
    coverImage: null,
    document: null,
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
