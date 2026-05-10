# StegaShare — Complete Build Blueprint
### Hide Documents Inside Images & Videos, Share Privately via Any Messaging App

---

## Table of Contents

1. [What Is This & How It Works](#1-what-is-this--how-it-works)
2. [Core Concept — LSB Steganography](#2-core-concept--lsb-steganography)
3. [System Architecture](#3-system-architecture)
4. [Complete End-to-End Flow](#4-complete-end-to-end-flow)
5. [Tech Stack](#5-tech-stack)
6. [Folder Structure](#6-folder-structure)
7. [Module-by-Module Build Plan](#7-module-by-module-build-plan)
8. [Core Algorithms](#8-core-algorithms)
9. [API Design](#9-api-design)
10. [Frontend Screens](#10-frontend-screens)
11. [Security Design](#11-security-design)
12. [Size & Capacity Calculations](#12-size--capacity-calculations)
13. [Week-by-Week Development Roadmap](#13-week-by-week-development-roadmap)
14. [Testing Plan](#14-testing-plan)
15. [Deployment Plan](#15-deployment-plan)
16. [Edge Cases & Gotchas](#16-edge-cases--gotchas)
17. [Future Features](#17-future-features)

---

## 1. What Is This & How It Works

**StegaShare** is a steganography application that lets users hide secret documents (PDFs, DOCs, spreadsheets, any file) inside ordinary image or video files. The resulting output file looks and feels like a normal photo — it can be shared on WhatsApp, Telegram, email, or any platform without raising suspicion. The intended recipient uses the same app to extract the hidden document.

### Why This Approach Works

Every digital image is made of pixels. Each pixel stores color as three numbers (Red, Green, Blue), each between 0 and 255. These numbers are stored as 8-bit binary values. The last 1–2 bits of each number have almost zero visual impact on the color — the human eye cannot distinguish between `11111100` and `11111101`. StegaShare replaces those invisible bits with the bits of your secret document.

**Result:**
- A 2 MB image → 2.05–2.1 MB after embedding a document
- The image looks pixel-for-pixel identical to the naked eye
- No metadata is added
- No suspicious file headers appear
- Passes through WhatsApp, Telegram, email, and cloud storage intact (when using PNG format)

---

## 2. Core Concept — LSB Steganography

### What is LSB?

LSB stands for **Least Significant Bit**. In an 8-bit number, the leftmost bit carries the most value (128), and the rightmost bit carries the least value (1). Changing the rightmost bit changes the color value by at most 1 out of 255 — completely invisible.

```
Original pixel R value:  11101100  (236)
After embedding bit '1': 11101101  (237)  ← difference of 1, invisible
After embedding bit '0': 11101100  (236)  ← unchanged
```

### Capacity Formula

```
Available capacity (bytes) = (image_width × image_height × 3 channels × bits_per_channel) / 8

Example — 1920×1080 image using 1 bit per channel:
= (1920 × 1080 × 3 × 1) / 8
= 777,600 bytes
= ~760 KB of raw data

After compression (typical 60% reduction):
= ~1.9 MB worth of original document fits
```

### Why 1 Bit Per Channel (Not 2)?

Using 2 bits per channel doubles capacity but creates a very subtle but detectable colour shift. Using 1 bit per channel is undetectable even under pixel-level forensic analysis. This app uses **1 bit per channel** by default, with an optional "high capacity" mode using 2 bits.

---

## 3. System Architecture

```
┌───────────────────────────────────────────────────────────────────────────────┐
│                     Next.js 14 (App Router) — Shared UI                       │
│              Tailwind CSS + shadcn/ui  ·  TypeScript                          │
│   ┌──────────────┐   ┌──────────────┐   ┌────────────────────────────────┐   │
│   │  Embed UI    │   │  Extract UI  │   │  How It Works / Settings       │   │
│   └──────┬───────┘   └──────┬───────┘   └────────────────────────────────┘   │
└──────────┼──────────────────┼────────────────────────────────────────────────┘
           │                  │
  ┌────────┴──────────────────┴────────┐     ┌──────────────────────────────────┐
  │  usePlatform() bridge hook         │     │  Web Deployment (Vercel)         │
  └────────┬──────────────────┬────────┘     │  Next.js API Routes              │
           │                  │              │  (POST /api/embed, /api/extract)  │
    Tauri  │            WASM  │              │         │                         │
    invoke │         ArrayBuf │              │  ┌──────▼──────────────────────┐  │
           │                  │              │  │  Rust → WASM (wasm-pack)   │  │
┌──────────▼──────────────────▼────────────┐ │  │  stega-core-wasm crate     │  │
│         Tauri v2 Rust Core               │ │  └────────────────────────────┘  │
│  (Desktop: Windows/macOS/Linux)          │ └──────────────────────────────────┘
│  (Mobile:  iOS / Android)                │
│                                          │
│  ┌───────────┐ ┌──────────┐ ┌─────────┐  │
│  │ flate2    │ │ aes-gcm  │ │  image  │  │
│  │(compress) │ │ + pbkdf2 │ │  crate  │  │
│  └───────────┘ └──────────┘ └─────────┘  │
└──────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility |
|---|---|
| Next.js UI | File selection, password input, capacity bar, download output |
| usePlatform() hook | Detects Tauri vs. browser, routes calls to correct bridge |
| tauri-bridge.ts | Wraps `invoke('embed_file' / 'extract_file' / 'check_capacity')` |
| wasm-bridge.ts | Calls compiled Rust WASM functions for the web build |
| Tauri v2 Rust core | `#[tauri::command]` handlers — orchestrate the full pipeline |
| `core/compressor.rs` | flate2 zlib level-9 compress/decompress |
| `core/encryptor.rs` | AES-256-GCM encrypt/decrypt, PBKDF2 key derivation |
| `core/header.rs` | Pack/unpack binary header (magic, sizes, filename) |
| `core/embedder.rs` | LSB bit embedding via `image` crate pixel access |
| `core/extractor.rs` | LSB bit extraction, reconstruct payload bytes |
| `core/validator.rs` | Capacity checks, format validation |
| stega-core-wasm | Same Rust core compiled to WASM via wasm-pack for web |

---

## 4. Complete End-to-End Flow

### Sender Flow (Embedding)

```
[User uploads image.jpg + secret.pdf]
           │
           ▼
[VALIDATE]
  • Image: JPG/PNG/WEBP/BMP → convert internally to RGB array
  • Document: any binary file (PDF, DOCX, XLSX, ZIP, etc.)
  • Check: compressed_doc_size ≤ image_capacity
           │
           ▼
[STEP 1 — COMPRESS]
  Input:  raw document bytes  (e.g. 800 KB PDF)
  Method: zlib.compress(data, level=9)
  Output: compressed bytes    (e.g. 320 KB)
           │
           ▼
[STEP 2 — BUILD HEADER]
  Header = [
    magic_number    : 4 bytes  (0x53544547 = "STEG")
    version         : 1 byte   (0x01)
    original_size   : 4 bytes  (original file size in bytes)
    filename_len    : 1 byte
    filename        : N bytes  (original filename, e.g. "secret.pdf")
    payload_size    : 4 bytes  (compressed+encrypted payload size)
  ]
           │
           ▼
[STEP 3 — ENCRYPT]
  Key     = PBKDF2(password, salt=random_16_bytes, iterations=200000, hash=SHA256)
  Cipher  = AES-256-GCM(key, nonce=random_12_bytes)
  Input:  header + compressed_bytes
  Output: nonce(12) + salt(16) + tag(16) + ciphertext
           │
           ▼
[STEP 4 — LSB EMBED]
  For each byte in payload:
    Convert byte to 8 bits
    Write each bit into the LSB of consecutive pixel channels (R, G, B, R, G, B...)
  First 32 bits = total payload length (so extractor knows when to stop)
           │
           ▼
[STEP 5 — SAVE AS PNG]
  Always save output as .PNG
  PNG is lossless — embedded bits survive exactly
  JPEG would destroy the embedded bits (lossy compression)
           │
           ▼
[OUTPUT: output_image.png]
  Looks identical to original
  Size increase: ~0.5–3% depending on document size
  User shares this file on WhatsApp / Telegram / email
```

### Receiver Flow (Extracting)

```
[User uploads output_image.png + enters password]
           │
           ▼
[STEP 1 — READ LSB BITS]
  Read first 32 pixel channels → get payload_length (4 bytes)
  Read next payload_length × 8 pixel channels → reconstruct payload bytes
           │
           ▼
[STEP 2 — DECRYPT]
  Read nonce (first 12 bytes of payload)
  Read salt  (next 16 bytes)
  Read tag   (next 16 bytes)
  Read ciphertext (remaining bytes)
  Key = PBKDF2(password, salt, iterations=200000)
  Plain = AES-256-GCM.decrypt_and_verify(ciphertext, tag)
  If password is wrong → authentication fails → error shown
           │
           ▼
[STEP 3 — PARSE HEADER]
  Verify magic number = 0x53544547
  Read original_size, filename, payload_size
           │
           ▼
[STEP 4 — DECOMPRESS]
  Output = zlib.decompress(plain_after_header)
  Verify: len(output) == original_size (integrity check)
           │
           ▼
[OUTPUT: secret.pdf]
  Original file, byte-for-byte identical to what was embedded
```

---

## 5. Tech Stack

### Primary Stack: Tauri v2 + Next.js + Rust

| Layer | Technology | Why |
|---|---|---|
| Frontend UI | Next.js 14 (App Router) + TypeScript | Shared across desktop, mobile, and web targets |
| Styling | Tailwind CSS + shadcn/ui | Premium components, dark mode, rapid iteration |
| Desktop shell | Tauri v2 (Windows / macOS / Linux) | Smallest binary, no Node.js bundled, native speed |
| Mobile shell | Tauri v2 Mobile (iOS / Android) | Same Rust core — no Flutter dependency needed |
| Core logic (desktop/mobile) | Rust `#[tauri::command]` | Native compiled, zero-overhead bit manipulation |
| Core logic (web) | Rust → WebAssembly via `wasm-pack` | Write once in Rust, run in any browser |
| Image processing | `image` crate (Rust) | PNG/JPG/WEBP pixel access, lossless PNG output |
| Compression | `flate2` crate (Rust) | zlib level-9, drop-in equivalent of Python's zlib |
| Encryption | `aes-gcm` + `pbkdf2` + `sha2` (RustCrypto) | Audited, no-std compatible, constant-time |
| Secure RNG | `rand` + `OsRng` (Rust) | Cryptographically secure, platform-native |
| WASM bindings | `wasm-bindgen` | JS ↔ Rust type bridging, no manual glue code |
| State management | Zustand | Lightweight, TypeScript-first, Tauri-compatible |
| Web API routes | Next.js API Routes (Node.js → WASM) | Serverless-compatible, Vercel-deployable |
| Native share | Tauri `share` plugin (v2) | Native share sheet on mobile (WhatsApp, Telegram) |
| Packaging | Tauri bundler | `.msi`, `.dmg`, `.AppImage`, `.apk`, `.ipa` |

---

## 6. Folder Structure

```
stegashare/                         ← Monorepo root
│
├── src-tauri/                      ← Tauri v2 Rust backend (desktop + mobile)
│   ├── src/
│   │   ├── main.rs                 ← Tauri app entry point
│   │   ├── lib.rs                  ← #[tauri::command] handlers (embed, extract, capacity)
│   │   └── core/
│   │       ├── mod.rs
│   │       ├── embedder.rs         ← LSB embed (image crate)
│   │       ├── extractor.rs        ← LSB extract
│   │       ├── encryptor.rs        ← AES-256-GCM + PBKDF2 (aes-gcm, pbkdf2, sha2)
│   │       ├── compressor.rs       ← zlib compress/decompress (flate2)
│   │       ├── header.rs           ← Binary header pack/unpack
│   │       └── validator.rs        ← Capacity checks, format validation
│   ├── icons/                      ← App icons for all platforms
│   ├── Cargo.toml                  ← Rust dependencies
│   ├── tauri.conf.json             ← Tauri config (bundle, permissions, mobile)
│   └── capabilities/               ← Tauri v2 permission files
│
├── stega-core-wasm/                ← Rust → WASM for web build
│   ├── src/
│   │   └── lib.rs                  ← wasm_bindgen exports (embed_wasm, extract_wasm)
│   └── Cargo.toml                  ← wasm-pack target, wasm-bindgen dep
│
├── src/                            ← Next.js 14 App Router frontend
│   ├── app/
│   │   ├── layout.tsx              ← Root layout, fonts, theme provider
│   │   ├── page.tsx                ← Home — mode selection (Hide / Extract)
│   │   ├── embed/
│   │   │   └── page.tsx            ← Embed page
│   │   ├── extract/
│   │   │   └── page.tsx            ← Extract page
│   │   ├── how-it-works/
│   │   │   └── page.tsx            ← Educational page
│   │   └── api/                    ← Web-only API routes (Next.js server)
│   │       ├── embed/route.ts      ← POST /api/embed → calls Rust WASM
│   │       ├── extract/route.ts    ← POST /api/extract → calls Rust WASM
│   │       └── capacity/route.ts   ← POST /api/capacity → calls Rust WASM
│   ├── components/
│   │   ├── ui/                     ← shadcn/ui base components
│   │   ├── FileDropzone.tsx        ← Drag & drop, file type validation
│   │   ├── PasswordInput.tsx       ← Password field + strength meter
│   │   ├── CapacityBar.tsx         ← Visual capacity usage indicator
│   │   ├── ProgressSteps.tsx       ← Pipeline step progress display
│   │   └── DownloadCard.tsx        ← Output file download card
│   ├── lib/
│   │   ├── tauri-bridge.ts         ← invoke() wrappers for Tauri commands
│   │   ├── wasm-bridge.ts          ← WASM module loader + function wrappers
│   │   └── utils.ts                ← Shared helpers (file size, formatting)
│   ├── hooks/
│   │   ├── usePlatform.ts          ← Detects Tauri vs browser, picks correct bridge
│   │   └── useStega.ts             ← Embed/extract state machine hook
│   └── store/
│       └── stegaStore.ts           ← Zustand global state
│
├── public/                         ← Static assets
│   └── wasm/                       ← Built WASM artefacts (from wasm-pack)
│       ├── stegashare_bg.wasm
│       └── stegashare.js
│
├── next.config.js                  ← output:'export' for Tauri; full Next.js for web
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## 7. Module-by-Module Build Plan

### Module 1 — Compressor (`core/compressor.rs`)

**Crate:** `flate2` (feature `zlib`)

**Purpose:** Reduce document size before embedding to maximise capacity.

**Functions:**
```rust
pub fn compress(data: &[u8]) -> Result<Vec<u8>, StegaError>
    // Uses flate2::write::ZlibEncoder, Compression::best() (level 9)

pub fn decompress(data: &[u8]) -> Result<Vec<u8>, StegaError>
    // Uses flate2::read::ZlibDecoder
    // Returns Err if data is corrupted
```

**Key detail:** Always verify `decompressed.len() == original_size` stored in the header.

---

### Module 2 — Encryptor (`core/encryptor.rs`)

**Crates:** `aes-gcm`, `pbkdf2`, `sha2`, `hmac`, `rand`

**Purpose:** Encrypt the compressed payload — unreadable without the password.

**Algorithm:** AES-256-GCM (authenticated encryption — tamper detection built in)

**Functions:**
```rust
pub fn encrypt(data: &[u8], password: &str) -> Result<Vec<u8>, StegaError>
    // 1. salt  = OsRng::fill_bytes(16)
    // 2. key   = pbkdf2_hmac_sha256(password, salt, 200_000, 32)
    // 3. nonce = OsRng::fill_bytes(12)
    // 4. cipher = Aes256Gcm::new(key)
    // 5. (ciphertext, tag) = cipher.encrypt(nonce, data)
    // 6. return salt(16) || nonce(12) || tag(16) || ciphertext

pub fn decrypt(data: &[u8], password: &str) -> Result<Vec<u8>, StegaError>
    // Split: salt=&data[0..16], nonce=&data[16..28], tag=&data[28..44], ct=&data[44..]
    // Derive key, decrypt + verify tag → StegaError::WrongPassword on failure
```

**Why 200,000 iterations?** Makes brute-force ~200,000× slower. At 10,000 guesses/second, an 8-character random password takes millions of years to crack.

---

### Module 3 — Header Builder (`core/header.rs`)

**Purpose:** Embed metadata so the extractor knows the original filename and sizes.

**Header Format (binary, big-endian):**

```
Offset  Size  Field
0       4     Magic number: 0x53544547 ("STEG")
4       1     Version: 0x01
5       4     Original file size (before compression), u32 big-endian
9       1     Filename length in bytes (max 255)
10      N     Filename bytes (UTF-8, no null terminator)
10+N    4     Compressed+encrypted payload size, u32 big-endian
```

```rust
pub fn build_header(original_size: u32, filename: &[u8], payload_size: u32) -> Vec<u8>
pub fn parse_header(data: &[u8]) -> Result<(Header, &[u8]), StegaError>
    // Returns parsed Header struct + remaining bytes (the payload)
```

---

### Module 4 — LSB Embedder (`core/embedder.rs`)

**Crate:** `image`

**Purpose:** Write payload bits into pixel LSBs.

**Algorithm:**
```rust
pub fn embed(img_bytes: &[u8], payload: &[u8]) -> Result<Vec<u8>, StegaError> {
    let img = image::load_from_memory(img_bytes)?.into_rgb8();
    let mut pixels: Vec<u8> = img.as_raw().to_vec();  // flat R,G,B,R,G,B...

    // First 32 pixel channels = payload length (4 bytes × 8 bits)
    let len_bits = to_bits(&(payload.len() as u32).to_be_bytes());
    let payload_bits = to_bits(payload);
    let all_bits: Vec<u8> = len_bits.into_iter().chain(payload_bits).collect();

    if all_bits.len() > pixels.len() {
        return Err(StegaError::CapacityExceeded);
    }
    for (i, bit) in all_bits.iter().enumerate() {
        pixels[i] = (pixels[i] & 0xFE) | bit;  // clear LSB, write our bit
    }
    // Reconstruct and encode as PNG
    let out = image::RgbImage::from_raw(img.width(), img.height(), pixels).unwrap();
    let mut buf = Vec::new();
    out.write_to(&mut Cursor::new(&mut buf), image::ImageFormat::Png)?;
    Ok(buf)
}
```

**Why PNG output always?** JPEG is lossy — it alters pixel values and destroys embedded bits. PNG is lossless — pixel values are stored exactly as written.

---

### Module 5 — LSB Extractor (`core/extractor.rs`)

**Crate:** `image`

**Purpose:** Read payload bits back out of pixel LSBs.

**Algorithm:**
```rust
pub fn extract(img_bytes: &[u8]) -> Result<Vec<u8>, StegaError> {
    let img = image::load_from_memory(img_bytes)?.into_rgb8();
    let pixels = img.as_raw();

    // Read 32 LSBs → payload length
    let len_bits: Vec<u8> = pixels[..32].iter().map(|b| b & 1).collect();
    let payload_len = bits_to_u32(&len_bits) as usize;

    // Read payload_len × 8 LSBs → payload bytes
    let payload_bits: Vec<u8> = pixels[32..32 + payload_len * 8]
        .iter().map(|b| b & 1).collect();
    Ok(bits_to_bytes(&payload_bits))
}
```

---

### Module 6 — Validator (`core/validator.rs`)

**Purpose:** Before embedding, confirm the document fits inside the image.

```rust
pub fn check_capacity(img_bytes: &[u8], doc_bytes: &[u8]) -> Result<CapacityInfo, StegaError> {
    let img = image::load_from_memory(img_bytes)?.into_rgb8();
    let (w, h) = img.dimensions();
    let available_bytes = (w * h * 3 / 8 - 4) as usize;  // 1 bit/channel, minus 32-bit header

    let compressed = compress(doc_bytes)?;
    let needed_bytes = compressed.len() + 44 + 20;  // AES overhead + header

    Ok(CapacityInfo {
        available_bytes,
        needed_bytes,
        fits: needed_bytes <= available_bytes,
        usage_percent: needed_bytes as f32 / available_bytes as f32 * 100.0,
        image_dimensions: (w, h),
        original_doc_size: doc_bytes.len(),
        compressed_doc_size: compressed.len(),
    })
}
```

---

### Module 7 — Tauri Commands (`lib.rs`)

**Purpose:** Expose the Rust core to the Next.js frontend via Tauri IPC.

```rust
#[tauri::command]
pub async fn embed_file(
    image: Vec<u8>,
    document: Vec<u8>,
    filename: String,
    password: String,
) -> Result<Vec<u8>, String> {
    core::pipeline::full_embed(&image, &document, &filename, &password)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn extract_file(
    image: Vec<u8>,
    password: String,
) -> Result<ExtractResult, String> {
    core::pipeline::full_extract(&image, &password)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn check_capacity(image: Vec<u8>, document: Vec<u8>) -> Result<CapacityInfo, String> {
    core::validator::check_capacity(&image, &document)
        .map_err(|e| e.to_string())
}
```

---

### Module 8 — TypeScript Bridges (`lib/tauri-bridge.ts` + `lib/wasm-bridge.ts`)

**Purpose:** Provide a unified API that the UI calls — routes to Tauri or WASM depending on runtime.

```typescript
// tauri-bridge.ts
import { invoke } from '@tauri-apps/api/core';
export const embedFile = (image: Uint8Array, doc: Uint8Array, filename: string, password: string) =>
  invoke<Uint8Array>('embed_file', { image, document: doc, filename, password });
export const extractFile = (image: Uint8Array, password: string) =>
  invoke<ExtractResult>('extract_file', { image, password });
export const checkCapacity = (image: Uint8Array, doc: Uint8Array) =>
  invoke<CapacityInfo>('check_capacity', { image, document: doc });

// wasm-bridge.ts (web build)
import init, { embed_wasm, extract_wasm, check_capacity_wasm } from '@/public/wasm/stegashare';
let wasmReady = false;
export async function initWasm() { if (!wasmReady) { await init(); wasmReady = true; } }
export const embedFile = async (...args) => { await initWasm(); return embed_wasm(...args); };
```

```typescript
// hooks/usePlatform.ts
import { isTauri } from '@tauri-apps/api/core';
export function useBridge() {
  return isTauri()
    ? import('@/lib/tauri-bridge')
    : import('@/lib/wasm-bridge');
}
```

---

### Module 9 — `Cargo.toml` Dependencies

```toml
[dependencies]
tauri        = { version = "2", features = ["protocol-asset"] }
image        = { version = "0.25", default-features = false, features = ["png", "jpeg", "webp"] }
aes-gcm      = "0.10"
pbkdf2       = { version = "0.12", features = ["hmac"] }
sha2         = "0.10"
hmac         = "0.12"
rand         = "0.8"
flate2       = "1.0"
serde        = { version = "1", features = ["derive"] }
thiserror    = "1"

[profile.release]
opt-level    = 3
lto          = true
codegen-units = 1
strip        = true
```

---



**Purpose:** Reduce document size before embedding to maximise capacity.

**Functions:**
```
compress(data: bytes) -> bytes
    Input:  raw file bytes
    Output: zlib-compressed bytes (level 9 = max compression)
    
decompress(data: bytes) -> bytes
    Input:  compressed bytes
    Output: original file bytes
    Raises: zlib.error if data is corrupted
```

**Key detail:** Always verify `len(decompressed) == original_size` stored in the header.

---

### Module 2 — Encryptor (`core/encryptor.py`)

**Purpose:** Encrypt the compressed payload so even if someone extracts the bits, they cannot read the document without the password.

**Algorithm:** AES-256-GCM

- GCM mode provides both **encryption** (confidentiality) and **authentication** (integrity). If even one bit is flipped during transit, decryption fails loudly — it does not silently return corrupted data.

**Functions:**
```
encrypt(data: bytes, password: str) -> bytes
    1. Generate random 16-byte salt
    2. Derive 32-byte key: PBKDF2(password, salt, 200000 iterations, SHA-256)
    3. Generate random 12-byte nonce
    4. Encrypt with AES-256-GCM → ciphertext + 16-byte auth tag
    5. Return: salt(16) + nonce(12) + tag(16) + ciphertext

decrypt(data: bytes, password: str) -> bytes
    1. Split: salt=data[0:16], nonce=data[16:28], tag=data[28:44], ct=data[44:]
    2. Derive key from password + salt (same PBKDF2 params)
    3. Decrypt and verify tag → raises ValueError on wrong password
    4. Return: plaintext bytes
```

**Why 200,000 iterations?** Makes brute-force attacks ~200,000x slower. At 10,000 password guesses/second on modern hardware, cracking a 8-character random password would take millions of years.

---

### Module 3 — Header Builder (`core/header.py`)

**Purpose:** Embed metadata (original filename, sizes, magic number) so the extractor knows exactly what it extracted.

**Header Format (binary):**

```
Offset  Size  Field
0       4     Magic number: 0x53544547 ("STEG")
4       1     Version: 0x01
5       4     Original file size (before compression), big-endian uint32
9       1     Filename length in bytes (max 255)
10      N     Filename bytes (UTF-8, no null terminator)
10+N    4     Compressed+encrypted payload size, big-endian uint32
```

---

### Module 4 — LSB Embedder (`core/embedder.py`)

**Purpose:** Write payload bits into pixel LSBs.

**Algorithm:**

```python
def embed(image_path: str, payload: bytes, output_path: str):
    img = Image.open(image_path).convert("RGB")
    pixels = bytearray(img.tobytes())          # flat array: R,G,B,R,G,B...

    # First 32 channels store payload length (4 bytes = 32 bits)
    length_bits = to_bits(len(payload).to_bytes(4, 'big'))
    payload_bits = to_bits(payload)
    all_bits = length_bits + payload_bits

    # Check capacity
    if len(all_bits) > len(pixels):
        raise ValueError("Document too large for this image")

    # Write bits into LSB of each channel byte
    for i, bit in enumerate(all_bits):
        pixels[i] = (pixels[i] & 0xFE) | bit   # clear LSB, set to our bit

    # Reconstruct image and save as PNG
    out_img = Image.frombytes("RGB", img.size, bytes(pixels))
    out_img.save(output_path, "PNG")
```

**Why PNG output always?** JPEG uses lossy compression — it will alter pixel values to reduce file size, which destroys the embedded bits. PNG is lossless — pixel values are stored exactly.

---

### Module 5 — LSB Extractor (`core/extractor.py`)

**Purpose:** Read payload bits back out of pixel LSBs.

**Algorithm:**

```python
def extract(image_path: str) -> bytes:
    img = Image.open(image_path).convert("RGB")
    pixels = bytearray(img.tobytes())

    # Read first 32 channels to get payload length
    length_bits = [pixels[i] & 1 for i in range(32)]
    payload_length = int(''.join(map(str, length_bits)), 2)

    # Read next payload_length * 8 channels
    total_bits = payload_length * 8
    payload_bits = [pixels[32 + i] & 1 for i in range(total_bits)]

    # Convert bits back to bytes
    payload = bytes([
        int(''.join(map(str, payload_bits[i:i+8])), 2)
        for i in range(0, total_bits, 8)
    ])
    return payload
```

---

### Module 6 — Validator (`core/validator.py`)

**Purpose:** Before embedding, check that the document will fit inside the image.

```python
def check_capacity(image_path: str, doc_path: str) -> dict:
    img = Image.open(image_path)
    w, h = img.size
    
    # Available bits: width × height × 3 channels × 1 bit each, minus 32 for length header
    available_bytes = (w * h * 3) // 8 - 4
    
    with open(doc_path, 'rb') as f:
        doc_bytes = f.read()
    
    compressed = zlib.compress(doc_bytes, level=9)
    # +44 bytes for AES overhead (salt + nonce + tag)
    # +20 bytes for our header
    needed_bytes = len(compressed) + 44 + 20
    
    return {
        "available_bytes": available_bytes,
        "needed_bytes": needed_bytes,
        "fits": needed_bytes <= available_bytes,
        "usage_percent": round(needed_bytes / available_bytes * 100, 1)
    }
```

---

## 8. Core Algorithms

### Full Embed Pipeline

```python
def full_embed(image_path, doc_path, password, output_path):
    # Read files
    with open(doc_path, 'rb') as f:
        doc_bytes = f.read()
    filename = os.path.basename(doc_path).encode('utf-8')
    
    # Step 1: Compress
    compressed = zlib.compress(doc_bytes, level=9)
    
    # Step 2: Build header
    header = build_header(
        original_size=len(doc_bytes),
        filename=filename,
        payload_size=len(compressed)
    )
    
    # Step 3: Encrypt (header + compressed data together)
    payload = encrypt(header + compressed, password)
    
    # Step 4: Embed
    embed(image_path, payload, output_path)
    
    return {
        "output_path": output_path,
        "original_doc_size": len(doc_bytes),
        "compressed_size": len(compressed),
        "payload_size": len(payload),
        "size_increase_bytes": len(payload)
    }
```

### Full Extract Pipeline

```python
def full_extract(image_path, password, output_dir):
    # Step 1: Extract raw payload from image
    payload = extract(image_path)
    
    # Step 2: Decrypt
    plain = decrypt(payload, password)  # raises ValueError on wrong password
    
    # Step 3: Parse header
    header, remaining = parse_header(plain)
    
    # Verify magic number
    if header['magic'] != b'STEG':
        raise ValueError("This image does not contain a StegaShare payload")
    
    # Step 4: Decompress
    doc_bytes = zlib.decompress(remaining)
    
    # Step 5: Integrity check
    if len(doc_bytes) != header['original_size']:
        raise ValueError("Integrity check failed — file may be corrupted")
    
    # Save file with original name
    output_path = os.path.join(output_dir, header['filename'])
    with open(output_path, 'wb') as f:
        f.write(doc_bytes)
    
    return output_path
```

---

## 9. API Design

StegaShare has **two API surfaces** depending on the build target:

| Target | Transport | Where defined |
|---|---|---|
| Desktop / Mobile (Tauri v2) | Tauri IPC — `invoke()` | `src-tauri/src/lib.rs` |
| Web (Next.js + Vercel) | HTTP — Next.js API Routes | `src/app/api/` |

The TypeScript bridges (`tauri-bridge.ts` / `wasm-bridge.ts`) expose an identical interface to the UI regardless of target.

---

### Tauri IPC Commands (Desktop + Mobile)

#### `embed_file`

```typescript
// Call from TypeScript via tauri-bridge.ts
const stegoPng: Uint8Array = await invoke('embed_file', {
  image: Uint8Array,      // raw bytes of cover image (JPG/PNG/WEBP)
  document: Uint8Array,   // raw bytes of file to hide
  filename: string,       // original filename e.g. "secret.pdf"
  password: string,       // encryption password
});
// Returns: PNG bytes ready to save to disk
```

**Errors (serialized as string):**
```
"CapacityExceeded: needed 720000 bytes, available 500000"
"UnsupportedFormat: only JPG, PNG, WEBP supported"
```

---

#### `extract_file`

```typescript
const result: ExtractResult = await invoke('extract_file', {
  image: Uint8Array,   // stego PNG bytes
  password: string,
});
// ExtractResult = { filename: string, data: Uint8Array, original_size: number }
```

**Errors:**
```
"WrongPassword"
"NoPayload: magic number not found"
"Corrupted: decompressed size mismatch"
```

---

#### `check_capacity`

```typescript
const info: CapacityInfo = await invoke('check_capacity', {
  image: Uint8Array,
  document: Uint8Array,
});
// CapacityInfo = {
//   fits: boolean, available_bytes: number, needed_bytes: number,
//   usage_percent: number, image_dimensions: [number, number],
//   original_doc_size: number, compressed_doc_size: number
// }
```

---

### Next.js API Routes (Web Build)

> These call the Rust WASM module server-side via `wasm-bridge.ts`.

#### `POST /api/embed`

**Request:** `multipart/form-data`

| Field | Type | Description |
|---|---|---|
| `image` | File | Cover image (JPG, PNG, WEBP) |
| `document` | File | File to hide |
| `password` | string | Encryption password |

**Response:** `application/octet-stream` — PNG bytes

**Response Headers:**
```
Content-Disposition: attachment; filename="steg_output.png"
X-Original-Size: 823456
X-Compressed-Size: 310234
X-Usage-Percent: 42.1
```

**Error Responses:**
```json
{ "error": "CAPACITY_EXCEEDED", "available_bytes": 500000, "needed_bytes": 720000 }
{ "error": "UNSUPPORTED_FORMAT" }
```

---

#### `POST /api/extract`

**Request:** `multipart/form-data`

| Field | Type | Description |
|---|---|---|
| `image` | File | Stego PNG |
| `password` | string | Password used during embed |

**Response:** `application/octet-stream` — original document bytes

**Response Headers:**
```
Content-Disposition: attachment; filename="secret.pdf"
X-Original-Filename: secret.pdf
X-Original-Size: 823456
```

**Error Responses:**
```json
{ "error": "WRONG_PASSWORD" }
{ "error": "NO_PAYLOAD" }
{ "error": "CORRUPTED" }
```

---

#### `POST /api/capacity`

**Request:** `multipart/form-data` — `image` + `document` files

**Response:**
```json
{
  "fits": true,
  "available_bytes": 760000,
  "needed_bytes": 320000,
  "usage_percent": 42.1,
  "image_dimensions": { "width": 1920, "height": 1080 },
  "original_doc_size": 823456,
  "compressed_doc_size": 310234,
  "compression_ratio": 62.3
}
```



---

### `POST /embed`

Embeds a document into an image.

**Request:** `multipart/form-data`

| Field | Type | Description |
|---|---|---|
| `image` | File | The cover image (JPG, PNG, WEBP) |
| `document` | File | The file to hide (PDF, DOCX, etc.) |
| `password` | string | Encryption password |

**Response:** Binary file download (PNG image)

**Response Headers:**
```
Content-Type: image/png
Content-Disposition: attachment; filename="steg_output.png"
X-Original-Size: 823456
X-Compressed-Size: 310234
X-Usage-Percent: 42.1
```

**Error Responses:**
```json
{ "error": "CAPACITY_EXCEEDED", "message": "Document too large for this image. Use a larger image or smaller document.", "available_bytes": 500000, "needed_bytes": 720000 }
{ "error": "UNSUPPORTED_FORMAT", "message": "Image format not supported. Use JPG, PNG, or WEBP." }
```

---

### `POST /extract`

Extracts a hidden document from a stego image.

**Request:** `multipart/form-data`

| Field | Type | Description |
|---|---|---|
| `image` | File | The stego image (must be PNG) |
| `password` | string | Encryption password used during embed |

**Response:** Binary file download (original document)

**Response Headers:**
```
Content-Disposition: attachment; filename="secret.pdf"
X-Original-Filename: secret.pdf
X-Original-Size: 823456
```

**Error Responses:**
```json
{ "error": "WRONG_PASSWORD", "message": "Incorrect password or this image contains no hidden data." }
{ "error": "NO_PAYLOAD", "message": "This image does not appear to contain a StegaShare payload." }
{ "error": "CORRUPTED", "message": "The payload appears corrupted. Was the image edited or re-compressed?" }
```

---

### `POST /capacity-check`

Check if a document fits inside an image before embedding.

**Request:** `multipart/form-data`

| Field | Type | Description |
|---|---|---|
| `image` | File | The cover image |
| `document` | File | The document to embed |

**Response:**
```json
{
  "fits": true,
  "available_bytes": 760000,
  "needed_bytes": 320000,
  "usage_percent": 42.1,
  "image_dimensions": { "width": 1920, "height": 1080 },
  "original_doc_size": 823456,
  "compressed_doc_size": 310234,
  "compression_ratio": 62.3
}
```

---

## 10. Frontend Screens

### Screen 1 — Home / Mode Selection
```
┌─────────────────────────────────────────────┐
│  🔒 StegaShare                              │
│  Hide documents inside images, privately    │
│                                             │
│  ┌───────────────┐  ┌───────────────┐      │
│  │   HIDE DOC   │  │  EXTRACT DOC  │      │
│  │   in image   │  │  from image   │      │
│  └───────────────┘  └───────────────┘      │
│                                             │
│  ─── How it works ───                       │
└─────────────────────────────────────────────┘
```

### Screen 2 — Embed Page
```
┌─────────────────────────────────────────────┐
│  Step 1: Choose your cover image            │
│  ┌──────────────────────────────────────┐   │
│  │  Drag & drop image here              │   │
│  │  JPG, PNG, WEBP — min. 500×500 px   │   │
│  └──────────────────────────────────────┘   │
│                                             │
│  Step 2: Choose document to hide            │
│  ┌──────────────────────────────────────┐   │
│  │  Drag & drop any file               │   │
│  │  PDF, DOCX, XLSX, ZIP...            │   │
│  └──────────────────────────────────────┘   │
│                                             │
│  Capacity: [████████░░░░░░░░] 42% used     │
│                                             │
│  Step 3: Set password                       │
│  [••••••••••••••]  Strength: Strong        │
│                                             │
│  [  EMBED & DOWNLOAD  ]                     │
└─────────────────────────────────────────────┘
```

### Screen 3 — Extract Page
```
┌─────────────────────────────────────────────┐
│  Upload the stego image                     │
│  ┌──────────────────────────────────────┐   │
│  │  Drop the PNG image here            │   │
│  └──────────────────────────────────────┘   │
│                                             │
│  Enter password                             │
│  [••••••••••••••]                          │
│                                             │
│  [  EXTRACT DOCUMENT  ]                     │
│                                             │
│  ✅ Extracted: report_q3.pdf (820 KB)       │
│  [  Download File  ]                        │
└─────────────────────────────────────────────┘
```

---

## 11. Security Design

### Threat Model

| Threat | How It's Handled |
|---|---|
| Someone intercepts the image | AES-256-GCM encryption — unreadable without password |
| Someone guesses the password | PBKDF2 with 200,000 iterations — brute force is impractical |
| Image is tampered with | GCM authentication tag fails, extraction aborts with error |
| File is corrupted in transit | Integrity check: decompressed size vs stored size |
| Someone detects steganography | LSB changes are statistically minimal; use high-quality images |
| Password is reused across files | Unique random salt per embed — same password → different keys |

### Password Key Derivation Detail

```
Key = PBKDF2-HMAC-SHA256(
    password = user_input_utf8,
    salt     = random_16_bytes  (generated fresh per embed, stored in payload),
    count    = 200_000,
    dklen    = 32               (256 bits for AES-256)
)
```

### What Is NOT Encrypted

- The fact that the file is a PNG exists on the filesystem (a determined observer can notice you're sending PNGs)
- The image itself (the cover image is visible to anyone)
- The file size (though it appears normal)

### What IS Encrypted

- The document content (fully AES-256-GCM encrypted)
- The original filename (included in the encrypted header)
- The original file size (included in the encrypted header)

---

## 12. Size & Capacity Calculations

### Image Capacity Table

| Image Resolution | Pixels | Available Capacity (1 bit/channel) | Fits at 60% compression |
|---|---|---|---|
| 640×480 (VGA) | 307,200 | ~115 KB | ~285 KB original doc |
| 1280×720 (HD) | 921,600 | ~345 KB | ~860 KB original doc |
| 1920×1080 (FHD) | 2,073,600 | ~777 KB | ~1.9 MB original doc |
| 2560×1440 (QHD) | 3,686,400 | ~1.38 MB | ~3.4 MB original doc |
| 3840×2160 (4K) | 8,294,400 | ~3.1 MB | ~7.7 MB original doc |

### Size Increase Calculation

```
Input:  cover.jpg (2,000,000 bytes)
        secret.pdf (500,000 bytes)

Compression:  500,000 → 200,000 bytes (60% reduction)
AES overhead: 200,000 + 44 = 200,044 bytes
Header:       200,044 + 20 = 200,064 bytes
LSB payload:  200,064 bytes embedded as bits in pixel channels

Output PNG size ≈ original_image_uncompressed / 3 * (compressed with PNG)
Typical PNG of a 2MB JPG ≈ 2.2–2.5 MB (PNG is lossless, often larger than JPG)
After embedding: +200 KB into the pixel data

Net increase: ~200 KB on a 2.2 MB PNG output ≈ +9%
```

**Note:** The output is always PNG regardless of input format. A 2 MB JPG input often becomes a 2.2–3 MB PNG output (due to PNG being lossless), plus the embedded payload on top. This is expected and unavoidable if you need lossless embedding.

### If Size Is Critical

- Ask the user to upload a high-resolution photo (4K) to give more headroom
- Compress the document externally first (zip it)
- Use 2-bit LSB mode (doubles capacity, minimal quality loss on high-resolution photos)

---

## 13. Development Roadmap (Tauri v2 + Next.js)

### Phase 1 — Rust Core Engine (Week 1–2)

**Goal:** All 6 core modules working in Rust, verified by CLI and `cargo test`.

**Tasks:**
- [ ] Init Rust workspace with `cargo new stegashare-core --lib`
- [ ] Add `flate2`, `aes-gcm`, `pbkdf2`, `sha2`, `hmac`, `rand`, `image`, `thiserror` to `Cargo.toml`
- [ ] Write `core/compressor.rs` — zlib compress/decompress (flate2)
- [ ] Write `core/encryptor.rs` — AES-256-GCM + PBKDF2 key derivation
- [ ] Write `core/header.rs` — binary header pack/unpack
- [ ] Write `core/embedder.rs` — LSB embed via `image` crate
- [ ] Write `core/extractor.rs` — LSB extract
- [ ] Write `core/validator.rs` — capacity check
- [ ] Write `core/pipeline.rs` — `full_embed()` + `full_extract()` orchestrators
- [ ] Write CLI binary (`main.rs`) for manual testing
- [ ] Run roundtrip test: embed PDF → extract → verify bytes identical

**Success check:**
```bash
cargo run -- embed photo.jpg secret.pdf "MyPassword123" output.png
cargo run -- extract output.png "MyPassword123" ./output/
# Compare: Get-FileHash secret.pdf, Get-FileHash ./output/secret.pdf  ← must match
cargo test
```

---

### Phase 2 — Tauri v2 Setup + IPC (Week 2–3)

**Goal:** Next.js UI talking to Rust core via Tauri IPC on desktop.

**Tasks:**
- [ ] Scaffold: `npx create-tauri-app@latest` with Next.js template
- [ ] Configure `next.config.js` → `output: 'export'` for Tauri static build
- [ ] Move Rust core into `src-tauri/src/core/`
- [ ] Add `#[tauri::command]` wrappers in `lib.rs` for `embed_file`, `extract_file`, `check_capacity`
- [ ] Register commands in `tauri::Builder` in `main.rs`
- [ ] Write `src/lib/tauri-bridge.ts` — typed `invoke()` wrappers
- [ ] Wire `usePlatform()` hook to route to tauri-bridge
- [ ] Set Tauri capabilities: `fs:allow-write-all`, `dialog:allow-save`
- [ ] Test end-to-end: pick image + PDF in Next.js UI → embed → save PNG → extract

---

### Phase 3 — Next.js UI (Week 3–4)

**Goal:** Complete, premium UI across all screens.

**Tasks:**
- [ ] Install Tailwind CSS + shadcn/ui components
- [ ] Build `FileDropzone.tsx` — drag & drop, image preview, file type validation
- [ ] Build `PasswordInput.tsx` — show/hide, zxcvbn strength meter
- [ ] Build `CapacityBar.tsx` — animated fill bar, "fits" / "too large" states
- [ ] Build `ProgressSteps.tsx` — step indicators (Compress → Encrypt → Embed)
- [ ] Build `DownloadCard.tsx` — output file info + download/save button
- [ ] Build Home page (`/`) — mode selection with animated cards
- [ ] Build Embed page (`/embed`) — 3-step flow, live capacity check
- [ ] Build Extract page (`/extract`) — upload + password → download result
- [ ] Build How It Works page (`/how-it-works`) — visual LSB explanation
- [ ] Add Zustand store for global embed/extract state
- [ ] Add loading states, error toasts, accessibility labels

---

### Phase 4 — WASM + Web Deployment (Week 4–5)

**Goal:** Same core running in the browser via WebAssembly; deployed to Vercel.

**Tasks:**
- [ ] Create `stega-core-wasm/` crate with `wasm-bindgen` exports
- [ ] Expose `embed_wasm(image: &[u8], doc: &[u8], filename: &str, password: &str) -> Vec<u8>`
- [ ] Expose `extract_wasm(image: &[u8], password: &str) -> JsValue` (ExtractResult)
- [ ] Expose `check_capacity_wasm(image: &[u8], doc: &[u8]) -> JsValue`
- [ ] Build with `wasm-pack build --target web --out-dir ../public/wasm`
- [ ] Write `src/lib/wasm-bridge.ts` — lazy-init WASM, same interface as tauri-bridge
- [ ] Write Next.js API routes (`/api/embed`, `/api/extract`, `/api/capacity`) calling WASM
- [ ] Configure `next.config.js` for server build (remove `output: 'export'` for web)
- [ ] Deploy to Vercel; set `NEXT_PUBLIC_BUILD_TARGET=web`
- [ ] Test full flow in browser (Chrome, Firefox, Safari)

---

### Phase 5 — Tauri v2 Mobile (Week 5–6)

**Goal:** iOS and Android apps using the same Rust core.

**Tasks:**
- [ ] Add iOS and Android targets: `tauri ios init` + `tauri android init`
- [ ] Configure `tauri.conf.json` with mobile bundle IDs and permissions
- [ ] Add Tauri `fs` plugin with scoped access for gallery/downloads
- [ ] Add Tauri `share` plugin for native share sheet (WhatsApp, Telegram)
- [ ] Add `dialog` plugin for native file picker
- [ ] Handle mobile-specific file paths (no absolute paths — use Tauri path APIs)
- [ ] Test on real Android device via `tauri android dev`
- [ ] Test on real iOS device via `tauri ios dev` (requires macOS + Xcode)
- [ ] Verify PNG shared via WhatsApp as document mode, extract succeeds

---

### Phase 6 — Polish, Testing & Packaging (Week 6+)

**Goal:** Production-ready installers and app store submissions.

**Tasks:**
- [ ] Write unit tests for all Rust modules (`cargo test` — all modules)
- [ ] Write integration tests: embed/extract roundtrip for PDF, DOCX, XLSX, ZIP
- [ ] Run real-world platform tests (see §14)
- [ ] Build desktop installers: `tauri build` → `.msi` (Windows), `.dmg` (macOS), `.AppImage` (Linux)
- [ ] Code-sign macOS `.dmg` (required for Gatekeeper)
- [ ] Code-sign Windows `.msi` (optional but recommended)
- [ ] Build mobile packages: `tauri android build` → `.apk`/`.aab`, `tauri ios build` → `.ipa`
- [ ] Write README with setup, build, and usage instructions
- [ ] Write `CONTRIBUTING.md`

---


## 14. Testing Plan

### Unit Tests (`cargo test` in `src-tauri/`)

| Module | Test Cases |
|---|---|
| `compressor` | Compress + decompress gives identical bytes; empty input; large file |
| `encryptor` | Encrypt + decrypt matches; wrong password returns `Err(WrongPassword)`; unique nonce per call |
| `header` | Pack + unpack gives same values; max-length filename; unicode filename (UTF-8) |
| `embedder` | Sufficient pixel count embeds correctly; `CapacityExceeded` on overflow; output is valid PNG |
| `extractor` | Reads back embedded payload exactly; returns `Err` on non-stego image |
| `validator` | Correct capacity calculation; handles JPG/PNG/WEBP; rejects images < 100×100 |

### Integration Tests

| Test | Expected Result |
|---|---|
| Embed PDF, extract PDF | Files are byte-identical (md5 match) |
| Embed DOCX, extract DOCX | Files are byte-identical |
| Embed ZIP, extract ZIP | Files are byte-identical |
| Wrong password on extract | 401 error, "Wrong password" message |
| Oversized document | 413 error, capacity details in response |
| JPEG input image | Works (converted to RGB internally), output is PNG |
| Grayscale image | Converted to RGB, works correctly |
| Minimum size image (100×100) | Very limited capacity, validator rejects large docs |

### Real-World Platform Tests

| Platform | Pass Condition |
|---|---|
| Telegram (file, not photo) | Extract succeeds — Telegram preserves files losslessly |
| WhatsApp (shared as document) | Extract succeeds — document mode bypasses re-compression |
| WhatsApp (shared as photo) | MAY FAIL — WhatsApp re-compresses photos as JPEG |
| Email attachment | Extract succeeds — email is lossless |
| Google Drive download | Extract succeeds — Drive is lossless |
| iMessage (as file) | Extract succeeds |

**Key guidance for users:** Always share the output PNG as a **document/file**, not as a photo, on WhatsApp. WhatsApp compresses photos as JPEG; it preserves documents as-is.

---

## 15. Deployment Plan

### Option A — Web (Vercel)

```
Next.js (App Router, full SSR) + WASM core → deploy to Vercel

Steps:
1. Build WASM: wasm-pack build stega-core-wasm --target web --out-dir ../public/wasm
2. Push code to GitHub
3. Connect Vercel to GitHub repo
4. Set env: NEXT_PUBLIC_BUILD_TARGET=web (disables Tauri IPC, enables WASM bridge)
5. Vercel auto-deploys on push — accessible from any browser worldwide
6. Custom domain + HTTPS handled by Vercel automatically
```

---

### Option B — Desktop (Tauri v2 Installers)

```
Build targets:
  Windows  → tauri build → .msi + .exe (NSIS)
  macOS    → tauri build → .dmg + .app (universal binary for Intel + Apple Silicon)
  Linux    → tauri build → .AppImage + .deb

Steps:
1. cargo tauri build --target x86_64-pc-windows-msvc   (Windows)
2. cargo tauri build --target universal-apple-darwin     (macOS universal)
3. cargo tauri build --target x86_64-unknown-linux-gnu   (Linux)
4. Distribute installers via GitHub Releases
5. Configure Tauri updater plugin for auto-updates
```

---

### Option C — Mobile (Tauri v2 Mobile)

```
Android:
  tauri android build
  Outputs: .apk (sideload) or .aab (Google Play)
  Sign with Android keystore before Play Store submission

iOS (requires macOS + Xcode):
  tauri ios build
  Outputs: .ipa
  Sign with Apple Developer certificate + provisioning profile
  Submit via Xcode Organizer or Transporter
```

---

### Build Matrix

| Target | Command | Output | Host OS Required |
|---|---|---|---|
| Web | `next build` | Vercel serverless | any |
| Windows | `tauri build` | `.msi` | Windows |
| macOS | `tauri build` | `.dmg` | macOS |
| Linux | `tauri build` | `.AppImage` | Linux |
| Android | `tauri android build` | `.apk` / `.aab` | any |
| iOS | `tauri ios build` | `.ipa` | macOS + Xcode |


---


## 16. Edge Cases & Gotchas

### WhatsApp Re-compression

WhatsApp compresses images when shared as photos. This **destroys embedded bits**. The solution is to share the PNG as a **file/document** (not as a photo). Both WhatsApp and Telegram support sending files — use that mode.

### JPEG Input Images

JPEG images can be used as the cover image. Internally, the app converts them to RGB pixel arrays before embedding. The output is always PNG (lossless). The output will be larger than the input JPG (PNG vs JPEG size difference) — this is expected.

### Transparent Images (PNG with Alpha Channel)

RGBA images have 4 channels instead of 3. The alpha channel can also be used for embedding, increasing capacity by 33%. Handle this by converting to RGBA mode and embedding into all 4 channels, or simplify by converting to RGB (dropping transparency) — document this choice.

### Very Large Documents

If a user tries to embed a 50 MB document, even a 4K image won't have enough capacity. The capacity check endpoint must be called before embedding to give a clear error with specific numbers.

### Image Editing After Embedding

If the recipient opens the stego image in Photoshop and saves it even with "no changes," the software may re-compress, re-sample, or alter pixel values, destroying the embedded data. The image must be downloaded and handled as a binary file, not opened and re-saved.

### Filename Encoding

Filenames can contain unicode characters (e.g. `документ.pdf` in Russian). Store filenames as UTF-8 bytes in the header. The 1-byte filename length field supports up to 255 bytes, which covers most filenames.

### Steganographic Detection (Steganalysis)

Sophisticated tools like StegExpose or StegDetect can detect LSB steganography in images with high-frequency noise patterns. To reduce detectability: prefer high-resolution natural photographs (not flat-colour graphics), use images with natural film grain, and avoid embedding near the image's white or black regions (where LSB changes are most detectable). For high-security use cases, consider DCT-domain steganography (F5 algorithm) instead of spatial-domain LSB.

---

## 17. Future Features

### Phase 2 — Video Steganography

Embed documents into video files by hiding data in specific frames.

```
Approach:
1. Open video with OpenCV
2. Select N evenly-spaced frames
3. Embed payload bits across selected frames (LSB per pixel per frame)
4. Reconstruct video with modified frames
5. Export as lossless MKV or use H.264 with CRF 0 (lossless)

Capacity: A 10-second 1080p video at 30fps = 300 frames = 300× image capacity
```

### Phase 3 — Asymmetric Key Mode

Instead of a shared password, use public-key cryptography:

```
Receiver generates: RSA-4096 or ECDH keypair → shares public key
Sender uses:        Public key to encrypt a random AES session key
Image contains:     Encrypted session key + AES-encrypted document
Receiver uses:      Private key to decrypt session key → decrypt document
```

This eliminates the need to share a password at all.

### Phase 4 — Stealth Mode (DCT Domain)

Instead of LSB in the spatial domain, embed in the DCT (Discrete Cosine Transform) coefficients of JPEG images. This is resistant to most statistical steganalysis tools and survives JPEG re-compression at high quality settings.

### Phase 5 — Browser Extension

A Chrome/Firefox extension that can right-click any image on a webpage and extract hidden documents if present.

### Phase 6 — QR Code as Password Channel

Generate a QR code that encodes the password + a hint. The sender shares the QR code via a separate channel. The app can scan the QR to auto-fill the password for extraction.

---

## Quick Start (After Building)

### Embed a Document

```bash
# Start the app
docker-compose up -d

# Open browser to http://localhost:3000
# 1. Go to "Hide Document"
# 2. Upload photo.jpg as cover image
# 3. Upload secret.pdf as document to hide
# 4. Enter a strong password
# 5. Click "Embed & Download"
# 6. Share the downloaded steg_output.png as a FILE (not photo) on WhatsApp
```

### Extract a Document

```bash
# Open browser to http://localhost:3000
# 1. Go to "Extract Document"
# 2. Upload steg_output.png
# 3. Enter the same password used during embedding
# 4. Click "Extract"
# 5. Download your original document
```

---

*Document version: 1.0 | StegaShare Build Blueprint*