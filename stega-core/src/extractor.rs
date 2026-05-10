use image::GenericImageView;
use crate::error::StegaError;

/**
 * Extraction Logic
 * 
 * Reverses the LSB embedding process by reading the specified number of bits
 * from each pixel channel.
 */
pub fn extract(image_bytes: &[u8]) -> Result<Vec<u8>, StegaError> {
    let img = image::load_from_memory(image_bytes)?;
    let (width, height) = img.dimensions();
    let rgb_img = img.to_rgb8();

    if width * height < 2 {
        return Err(StegaError::NoPayload);
    }

    // 1. Read bit_depth from Pixel(0,0) metadata
    let bit_depth = {
        let pixel = rgb_img.get_pixel(0, 0);
        let b0 = pixel.0[0] & 1;
        let b1 = pixel.0[1] & 1;
        let b2 = pixel.0[2] & 1;
        (b0 | (b1 << 1) | (b2 << 2)) as usize + 1
    };

    if bit_depth > 8 {
        return Err(StegaError::Corrupted);
    }

    // 2. Extract bits into a buffer
    let mut payload_len: Option<usize> = None;
    let mut payload_bytes = Vec::new();
    let mut current_byte = 0u8;
    let mut bit_count = 0;

    'outer: for y in 0..height {
        for x in 0..width {
            if x == 0 && y == 0 { continue; } // Skip metadata pixel
            
            let pixel = rgb_img.get_pixel(x, y);
            for channel in 0..3 {
                for b in 0..bit_depth {
                    let bit = (pixel.0[channel] >> b) & 1;
                    
                    // Reconstruct bytes bit-by-bit
                    current_byte = (current_byte << 1) | bit;
                    bit_count += 1;

                    if bit_count == 8 {
                        payload_bytes.push(current_byte);
                        current_byte = 0;
                        bit_count = 0;

                        // Once we have 4 bytes, we know the total payload length
                        if payload_len.is_none() && payload_bytes.len() == 4 {
                            let len = u32::from_be_bytes(payload_bytes[0..4].try_into().unwrap()) as usize;
                            // Sanity check: payload shouldn't be larger than physical bits available
                            let total_avail = ((width * height - 1) as usize * 3 * bit_depth) / 8;
                            if len > total_avail || len == 0 {
                                return Err(StegaError::NoPayload);
                            }
                            payload_len = Some(len);
                        }

                        // Stop extraction as soon as we have reached the exact payload size
                        if let Some(len) = payload_len {
                            if payload_bytes.len() == 4 + len {
                                break 'outer;
                            }
                        }
                    }
                }
            }
        }
    }

    if let Some(len) = payload_len {
        if payload_bytes.len() == 4 + len {
            return Ok(payload_bytes[4..].to_vec());
        }
    }

    Err(StegaError::NoPayload)
}
