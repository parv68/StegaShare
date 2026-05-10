'use client';

import { useEffect, useState } from 'react';

// Use common types for the interface
export interface ExtractResult {
  filename: string;
  data: Uint8Array;
  original_size: number;
}

export interface CapacityInfo {
  fits: boolean;
  available_bytes: number;
  needed_bytes: number;
  usage_percent: number;
  image_dimensions: [number, number];
  original_doc_size: number;
  compressed_doc_size: number;
}

export interface StegaBridge {
  embedFile: (image: Uint8Array, document: Uint8Array, filename: string, password: string) => Promise<Uint8Array>;
  extractFile: (image: Uint8Array, password: string) => Promise<ExtractResult>;
  checkCapacity: (image: Uint8Array, document: Uint8Array) => Promise<CapacityInfo>;
}

export function usePlatform() {
  const [bridge, setBridge] = useState<StegaBridge | null>(null);
  const [platform, setPlatform] = useState<'tauri' | 'web' | 'loading'>('loading');

  useEffect(() => {
    const detectPlatform = async () => {
      // Tauri v2 detection: check if __TAURI_INTERNALS__ exists or use @tauri-apps/api/core
      try {
        const { isTauri } = await import('@tauri-apps/api/core');
        if (isTauri()) {
          const tauriBridge = await import('@/lib/tauri-bridge');
          setBridge(tauriBridge as unknown as StegaBridge);
          setPlatform('tauri');
        } else {
          const wasmBridge = await import('@/lib/wasm-bridge');
          setBridge(wasmBridge as unknown as StegaBridge);
          setPlatform('web');
        }
      } catch (e) {
        // Fallback to web if Tauri API fails to load
        const wasmBridge = await import('@/lib/wasm-bridge');
        setBridge(wasmBridge as unknown as StegaBridge);
        setPlatform('web');
      }
    };

    detectPlatform();
  }, []);

  return { bridge, platform };
}
