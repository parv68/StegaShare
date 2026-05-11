'use client';

/**
 * useStega Hook
 *
 * Orchestrates the end-to-end steganography workflow.
 *
 * Multi-file bundling:
 *   When more than one file is selected, all documents are zipped together
 *   using JSZip before encryption. The archive is given the filename
 *   "stegashare_bundle.zip" so the extractor knows to present individual files.
 *
 * Single file:
 *   Passed directly to the Rust core without any wrapping.
 *
 * @author  StegaShare Contributors
 * @license MIT
 */

import { useStegaStore } from '@/store/stegaStore';
import { usePlatform } from '@/hooks/usePlatform';
import { fileToUint8Array, downloadUint8Array } from '@/lib/utils';

export function useStega() {
  const { bridge } = usePlatform();
  const store = useStegaStore();

  /**
   * EMBED FLOW
   * 1. Converts File objects to Uint8Arrays (zips if multiple files)
   * 2. Passes buffers to the Rust core via the platform bridge
   * 3. Triggers an automatic download of the resulting stego-image
   */
  const handleEmbed = async () => {
    if (!bridge || !store.coverImage || store.documents.length === 0 || !store.password) {
      store.setError('Missing required files or security credentials.');
      return;
    }

    try {
      store.startProcessing('Reading files…');
      const imgBytes = await fileToUint8Array(store.coverImage);

      let docBytes: Uint8Array;
      let docName: string;

      if (store.documents.length === 1) {
        // Single file — embed directly
        docBytes = await fileToUint8Array(store.documents[0]);
        docName = store.documents[0].name;
        store.startProcessing('Encrypting…');
      } else {
        // Multiple files — bundle into a ZIP first
        store.startProcessing('Bundling files into ZIP…');
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        for (const file of store.documents) {
          const bytes = await fileToUint8Array(file);
          zip.file(file.name, bytes);
        }
        const zipBlob = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        docBytes = zipBlob;
        docName = 'stegashare_bundle.zip';
        store.startProcessing('Encrypting bundle…');
      }

      store.setProgress(30);

      // Invoke Rust core
      const result = await bridge.embedFile(imgBytes, docBytes, docName, store.password);

      store.setProgress(100);
      store.setResult(result);
      store.stopProcessing();

      // Auto-download the stego-image (always PNG)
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
   * 4. If the recovered file is a StegaShare ZIP bundle, auto-downloads all files individually
   */
  const handleExtract = async () => {
    if (!bridge || !store.coverImage || !store.password) {
      store.setError('Please provide the carrier image and matching password.');
      return;
    }

    try {
      store.startProcessing('Scanning pixels…');
      const imgBytes = await fileToUint8Array(store.coverImage);

      store.setProgress(40);
      store.startProcessing('GCM Authentication & Decryption…');

      const result = await bridge.extractFile(imgBytes, store.password);

      store.setProgress(100);
      store.stopProcessing();

      // Detect and handle ZIP bundles from multi-file embeds
      if (result.filename === 'stegashare_bundle.zip') {
        store.startProcessing('Unpacking bundle…');
        const JSZip = (await import('jszip')).default;
        const zip = await JSZip.loadAsync(result.data);

        const files = Object.keys(zip.files).filter(name => !zip.files[name].dir);
        
        for (const filename of files) {
          const content = await zip.files[filename].async('uint8array');
          downloadUint8Array(content, filename);
        }
        store.stopProcessing();
        // Surface the bundle as the result so the UI shows the download card
        store.setResult({ ...result, filename: `Bundle (${files.length} files)` });
      } else {
        store.setResult(result);
        downloadUint8Array(result.data, result.filename);
      }

    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      store.setError(msg.includes('tag') || msg.includes('decrypt')
        ? 'Wrong password or this image contains no hidden data.'
        : msg
      );
    }
  };

  /**
   * CAPACITY PRE-FLIGHT
   * Uses the first document's size (or total ZIP estimate) to calculate capacity.
   */
  const checkCapacity = async () => {
    if (!bridge || !store.coverImage || store.documents.length === 0) return;

    try {
      const imgBytes = await fileToUint8Array(store.coverImage);

      // For capacity estimation, efficiently concatenate all document bytes
      const totalSize = store.documents.reduce((acc, f) => acc + f.size, 0);
      const docBytes = new Uint8Array(totalSize);
      let offset = 0;
      
      for (const doc of store.documents) {
        const bytes = await fileToUint8Array(doc);
        docBytes.set(bytes, offset);
        offset += bytes.length;
      }

      const info = await bridge.checkCapacity(imgBytes, docBytes);
      store.setCapacity(info);
    } catch (err) {
      // Silently fail — capacity is informational only
    }
  };

  return {
    handleEmbed,
    handleExtract,
    checkCapacity,
    isProcessing: store.isProcessing,
    error: store.error,
    result: store.embedResult || store.extractResult,
  };
}
