use crate::error::StegaError;

const MAGIC: &[u8; 4] = b"STEG";
const VERSION: u8 = 2; // Incremented version for bit-depth support

pub struct StegaHeader {
    pub original_size: u32,
    pub filename: String,
    pub bit_depth: u8,
}

impl StegaHeader {
    pub fn new(original_size: u32, filename: String, bit_depth: u8) -> Self {
        Self { original_size, filename, bit_depth }
    }

    pub fn pack(&self) -> Vec<u8> {
        let mut buffer = Vec::new();
        buffer.extend_from_slice(MAGIC);
        buffer.push(VERSION);
        buffer.extend_from_slice(&self.original_size.to_be_bytes());
        buffer.push(self.bit_depth); // New field: bits per channel
        
        let filename_bytes = self.filename.as_bytes();
        let filename_len = filename_bytes.len().min(255) as u8;
        buffer.push(filename_len);
        buffer.extend_from_slice(&filename_bytes[..filename_len as usize]);
        
        buffer
    }

    pub fn unpack(data: &[u8]) -> Result<(Self, usize), StegaError> {
        if data.len() < 11 {
            return Err(StegaError::NoPayload);
        }

        if &data[0..4] != MAGIC {
            return Err(StegaError::NoPayload);
        }

        let version = data[4];
        let original_size = u32::from_be_bytes(data[5..9].try_into().unwrap());
        
        let (bit_depth, filename_len_idx) = if version >= 2 {
            (data[9], 10)
        } else {
            (1, 9) // Default to 1-bit for v1
        };

        let filename_len = data[filename_len_idx] as usize;

        if data.len() < (filename_len_idx + 1) + filename_len {
            return Err(StegaError::Corrupted);
        }

        let filename = String::from_utf8_lossy(&data[filename_len_idx + 1 .. filename_len_idx + 1 + filename_len]).into_owned();
        
        Ok((Self { original_size, filename, bit_depth }, (filename_len_idx + 1) + filename_len))
    }
}
