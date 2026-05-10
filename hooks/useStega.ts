'use client';

/**
 * useStega Hook
 * 
 * Orchestrates the end-to-end steganography workflow.
 * Handles file conversion, capacity validation, and invokes the platform-specific
 * bridge (WASM for Web, Tauri for Desktop).
 */

import { useStegaStore } from '@/store/stegaStore';
import { usePlatform } from '@/hooks/usePlatform';
import { fileToUint8Array, downloadUint8Array } from '@/lib/utils';

export function useStega() {
  const { bridge } = usePlatform();
  const store = useStegaStore();

  /**
   * EMBED FLOW
   * 1. Converts File objects to Uint8Arrays
   * 2. Passes buffers to the Rust core via the platform bridge
   * 3. Triggers an automatic download of the resulting stego-image
   */
  const handleEmbed = async () => {
    if (!bridge || !store.coverImage || !store.document || !store.password) {
      store.setError('Missing required files or security credentials.');
      return;
    }

    try {
      store.startProcessing('Optimizing & Encrypting...');
      
      // Convert browser files to raw bytes for Rust consumption
      const imgBytes = await fileToUint8Array(store.coverImage);
      const docBytes = await fileToUint8Array(store.document);
      
      store.setProgress(30);
      store.statusMessage = 'LSB Pixel Manipulation...';
      
      // Invoke the Rust core (shared between Web and Desktop)
      const result = await bridge.embedFile(
        imgBytes, 
        docBytes, 
        store.document.name, 
        store.password
      );

      store.setProgress(100);
      store.setResult(result);
      store.stopProcessing();
      
      // Trigger download of the new stego-image (always PNG to prevent lossy compression)
      downloadUint8Array(result, `steg_${store.coverImage.name.split('.')[0]}.png`, 'image/png');

    } catch (err) {
      store.setError(err instanceof Error ? err.message : String(err));
    }
  };

  /**
   * EXTRACT FLOW
   * 1. Decodes LSB bits from the carrier image
   * 2. Decrypts the payload using the provided password
   * 3. Recovers the original filename and document bytes
   */
  const handleExtract = async () => {
    if (!bridge || !store.coverImage || !store.password) {
      store.setError('Please provide the carrier image and matching password.');
      return;
    }

    try {
      store.startProcessing('Scanning pixels...');
      
      const imgBytes = await fileToUint8Array(store.coverImage);
      
      store.setProgress(40);
      store.statusMessage = 'GCM Authentication & Decryption...';
      
      const result = await bridge.extractFile(imgBytes, store.password);

      store.setProgress(100);
      store.setResult(result);
      store.stopProcessing();

      // Trigger download of the original document
      downloadUint8Array(result.data, result.filename);

    } catch (err) {
      // If password is wrong, the AES-GCM auth tag check in Rust will fail
      const msg = err instanceof Error ? err.message : String(err);
      store.setError(msg.includes('tag') ? 'Incorrect password or corrupted image.' : msg);
    }
  };

  /**
   * CAPACITY PRE-FLIGHT
   * Calculates how much data can fit in the image before the user hits 'Embed'.
   */
  const checkCapacity = async () => {
    if (!bridge || !store.coverImage || !store.document) return;

    try {
      const imgBytes = await fileToUint8Array(store.coverImage);
      const docBytes = await fileToUint8Array(store.document);
      const info = await bridge.checkCapacity(imgBytes, docBytes);
      store.setCapacity(info);
    } catch (err) {
      // Silently fail for capacity check
    }
  };

  return {
    handleEmbed,
    handleExtract,
    checkCapacity,
    isProcessing: store.isProcessing,
    error: store.error,
    result: store.embedResult || store.extractResult
  };
}
