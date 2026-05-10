use serde::{Serialize, Deserialize};
use crate::error::StegaError;
use crate::{compressor, encryptor, header, embedder, extractor, validator};
use image::GenericImageView;

#[derive(Debug, Serialize, Deserialize)]
pub struct ExtractResult {
    pub filename: String,
    pub data: Vec<u8>,
    pub original_size: u32,
}

pub fn full_embed(
    image_bytes: &[u8],
    document_bytes: &[u8],
    filename: &str,
    password: &str
) -> Result<Vec<u8>, StegaError> {
    let img = image::load_from_memory(image_bytes)?;
    let (w, h) = img.dimensions();
    let total_pixels = (w * h) as usize;

    // 1. Compress document
    let compressed = compressor::compress(document_bytes)?;
    
    // 2. Initial header to estimate size (bit_depth=1 for now)
    let temp_head = header::StegaHeader::new(document_bytes.len() as u32, filename.to_string(), 1);
    let mut temp_payload = temp_head.pack();
    temp_payload.extend_from_slice(&compressed);
    
    // 3. Encrypt to get final physical size
    let encrypted_payload = encryptor::encrypt(&temp_payload, password)?;
    let needed_bits = (encrypted_payload.len() + 4) * 8; // length prefix + payload
    
    // 4. Calculate final required bit depth
    let bit_depth = validator::get_required_bit_depth(total_pixels, needed_bits);
    
    // 5. Re-pack header with correct bit depth
    let final_head = header::StegaHeader::new(document_bytes.len() as u32, filename.to_string(), bit_depth);
    let mut final_payload = final_head.pack();
    final_payload.extend_from_slice(&compressed);
    
    // 6. Final encryption
    let final_encrypted = encryptor::encrypt(&final_payload, password)?;
    
    // 7. Embed with calculated depth
    embedder::embed(image_bytes, &final_encrypted, bit_depth)
}

pub fn full_extract(
    image_bytes: &[u8],
    password: &str
) -> Result<ExtractResult, StegaError> {
    // 1. Extract raw encrypted payload (extractor now handles bit-depth automatically)
    let encrypted_payload = extractor::extract(image_bytes)?;
    
    // 2. Decrypt
    let payload = encryptor::decrypt(&encrypted_payload, password)?;
    
    // 3. Unpack header (which tells us the original size and filename)
    let (head, header_len) = header::StegaHeader::unpack(&payload)?;
    
    // 4. Decompress remaining data
    let compressed_data = &payload[header_len..];
    let original_data = compressor::decompress(compressed_data)?;
    
    // 5. Integrity check
    if original_data.len() != head.original_size as usize {
        return Err(StegaError::Corrupted);
    }
    
    Ok(ExtractResult {
        filename: head.filename,
        data: original_data,
        original_size: head.original_size,
    })
}
