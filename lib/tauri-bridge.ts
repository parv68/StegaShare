import { invoke } from '@tauri-apps/api/core';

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

export async function embedFile(
  image: Uint8Array, 
  document: Uint8Array, 
  filename: string, 
  password: string
): Promise<Uint8Array> {
  return invoke<Uint8Array>('embed_file', { 
    image: Array.from(image), 
    document: Array.from(document), 
    filename, 
    password 
  });
}

export async function extractFile(
  image: Uint8Array, 
  password: string
): Promise<ExtractResult> {
  const result = await invoke<ExtractResult>('extract_file', { 
    image: Array.from(image), 
    password 
  });
  if (Array.isArray(result.data)) {
    result.data = new Uint8Array(result.data);
  }
  return result;
}

export async function checkCapacity(
  image: Uint8Array, 
  document: Uint8Array
): Promise<CapacityInfo> {
  return invoke<CapacityInfo>('check_capacity', { 
    image: Array.from(image), 
    document: Array.from(document) 
  });
}
