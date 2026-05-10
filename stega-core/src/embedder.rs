use image::{DynamicImage, GenericImageView, imageops::FilterType};
use crate::error::StegaError;
use std::io::Cursor;

/**
 * Enhanced Embedder
 * 
 * Supports dynamic bit-depth and automatic upscaling to ensure that any file
 * can be embedded into any image, regardless of initial capacity.
 */
pub fn embed(image_bytes: &[u8], payload: &[u8], mut bit_depth: u8) -> Result<Vec<u8>, StegaError> {
    let mut img = image::load_from_memory(image_bytes)?;
    let (mut width, mut height) = img.dimensions();

    let payload_len_with_prefix = payload.len() + 4;
    let needed_bits = payload_len_with_prefix * 8;

    // 1. Handle extreme cases where even 8-bit depth isn't enough
    // We upscale the image until it can hold the data at 8-bit depth.
    let mut total_pixels = (width * height) as usize;
    if total_pixels < 2 || (needed_bits > (total_pixels - 1) * 3 * 8) {
        // Calculate needed pixels at 8-bit depth
        let needed_pixels = (needed_bits / (3 * 8)) + 2;
        let scale_factor = ((needed_pixels as f64) / (total_pixels as f64)).sqrt();
        
        let new_w = ((width as f64) * scale_factor).ceil() as u32;
        let new_h = ((height as f64) * scale_factor).ceil() as u32;
        
        // Upscale the image
        img = img.resize(new_w, new_h, FilterType::Lanczos3);
        let dims = img.dimensions();
        width = dims.0;
        height = dims.1;
        total_pixels = (width * height) as usize;
        
        // If we upscaled, we might as well use a high bit depth to keep image size reasonable
        bit_depth = 8;
    }

    let mut rgb_img = img.to_rgb8();

    // 2. Store bit_depth in Pixel(0,0) LSBs
    {
        let pixel = rgb_img.get_pixel_mut(0, 0);
        let val = bit_depth.saturating_sub(1);
        pixel.0[0] = (pixel.0[0] & 0xFE) | ((val >> 0) & 1);
        pixel.0[1] = (pixel.0[1] & 0xFE) | ((val >> 1) & 1);
        pixel.0[2] = (pixel.0[2] & 0xFE) | ((val >> 2) & 1);
    }

    // 3. Prepare data bits
    let mut data_to_hide = (payload.len() as u32).to_be_bytes().to_vec();
    data_to_hide.extend_from_slice(payload);

    let mut data_bits = Vec::with_capacity(data_to_hide.len() * 8);
    for byte in data_to_hide {
        for i in 0..8 {
            data_bits.push((byte >> (7 - i)) & 1);
        }
    }

    // 4. Embed bits starting from (1,0)
    let mut bit_idx = 0;
    let depth = bit_depth as usize;
    'outer: for y in 0..height {
        for x in 0..width {
            if x == 0 && y == 0 { continue; }
            
            let pixel = rgb_img.get_pixel_mut(x, y);
            for channel in 0..3 {
                for b in 0..depth {
                    if bit_idx >= data_bits.len() { break 'outer; }
                    
                    let bit = data_bits[bit_idx];
                    let mask = !(1 << b);
                    pixel.0[channel] = (pixel.0[channel] & mask) | (bit << b);
                    
                    bit_idx += 1;
                }
            }
        }
    }

    let mut output = Vec::new();
    let mut cursor = Cursor::new(&mut output);
    DynamicImage::ImageRgb8(rgb_img).write_to(&mut cursor, image::ImageFormat::Png)?;

    Ok(output)
}
