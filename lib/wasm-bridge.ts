/**
 * WebAssembly Bridge
 * 
 * This module acts as the glue between the Next.js frontend and the 
 * compiled Rust core (stega-core-wasm).
 * 
 * It handles the asynchronous loading of the .wasm binary and provides
 * a typed interface for the rest of the application.
 * 
 * @module wasm-bridge
 */

import init, { embed_wasm, extract_wasm, check_capacity_wasm } from './wasm-gen/stegashare';

export interface ExtractResult {
  filename: string;
  data: Uint8Array;
}

export interface CapacityInfo {
  available_bytes: number;
  compressed_doc_size: number;
  usage_percent: number;
  fits: boolean;
}

/**
 * Ensures the WASM module is initialized before any calls are made.
 * Next.js handles this during the dynamic import lifecycle.
 */
export async function initializeWasm() {
  await init();
}

/**
 * Hides a file inside an image.
 * 
 * @param image - Carrier image bytes
 * @param document - Secret file bytes
 * @param filename - Original name of the secret file
 * @param password - Encryption key
 * @returns The new stego-image bytes (PNG)
 */
export async function embedFile(
  image: Uint8Array,
  document: Uint8Array,
  filename: string,
  password: string
): Promise<Uint8Array> {
  await initializeWasm();
  return embed_wasm(image, document, filename, password);
}

/**
 * Extracts a file from a stego-image.
 * 
 * @param image - Stego-image bytes
 * @param password - Decryption key
 * @returns Object containing the filename and raw data
 */
export async function extractFile(
  image: Uint8Array,
  password: string
): Promise<ExtractResult> {
  await initializeWasm();
  const result = extract_wasm(image, password);
  return result as ExtractResult;
}

/**
 * Analyzes the capacity of a carrier image against a payload.
 */
export async function checkCapacity(
  image: Uint8Array,
  document: Uint8Array
): Promise<CapacityInfo> {
  await initializeWasm();
  const info = check_capacity_wasm(image, document);
  return info as CapacityInfo;
}
