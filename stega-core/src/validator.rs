use image::GenericImageView;
use crate::error::StegaError;
use crate::compressor;
use serde::{Serialize, Deserialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct CapacityInfo {
    pub fits: bool,
    pub available_bytes: usize,
    pub needed_bytes: usize,
    pub usage_percent: f32,
    pub image_dimensions: (u32, u32),
    pub original_doc_size: usize,
    pub compressed_doc_size: usize,
}

pub fn check_capacity(image_bytes: &[u8], document_bytes: &[u8]) -> Result<CapacityInfo, StegaError> {
    let img = image::load_from_memory(image_bytes)?;
    let (w, h) = img.dimensions();
    
    let available_bits = (w * h * 3) as usize;
    let available_bytes = (available_bits / 8).saturating_sub(64); // Safety buffer

    let compressed = compressor::compress(document_bytes)?;
    let compressed_doc_size = compressed.len();
    
    let encryption_overhead = 16 + 12 + 16 + 128; 
    let needed_bytes = compressed_doc_size + encryption_overhead;

    let fits = needed_bytes <= available_bytes;
    let usage_percent = (needed_bytes as f32 / available_bytes as f32) * 100.0;

    Ok(CapacityInfo {
        fits,
        available_bytes,
        needed_bytes,
        usage_percent,
        image_dimensions: (w, h),
        original_doc_size: document_bytes.len(),
        compressed_doc_size,
    })
}

pub fn get_required_bit_depth(total_pixels: usize, total_payload_bits: usize) -> u8 {
    let remaining_pixels = total_pixels.saturating_sub(1); // One pixel reserved for bit-depth metadata
    if remaining_pixels == 0 { return 1; }
    
    for depth in 1..=8 {
        if total_payload_bits <= remaining_pixels * 3 * depth {
            return depth as u8;
        }
    }
    8 // Max out at 8 if it still doesn't fit
}
