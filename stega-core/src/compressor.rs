use flate2::write::ZlibEncoder;
use flate2::read::ZlibDecoder;
use flate2::Compression;
use std::io::{Read, Write};
use crate::error::StegaError;

pub fn compress(data: &[u8]) -> Result<Vec<u8>, StegaError> {
    let mut encoder = ZlibEncoder::new(Vec::new(), Compression::best());
    encoder.write_all(data).map_err(|e| StegaError::CompressionError(e.to_string()))?;
    encoder.finish().map_err(|e| StegaError::CompressionError(e.to_string()))
}

pub fn decompress(data: &[u8]) -> Result<Vec<u8>, StegaError> {
    let mut decoder = ZlibDecoder::new(data);
    let mut decompressed = Vec::new();
    decoder.read_to_end(&mut decompressed).map_err(|e| StegaError::CompressionError(e.to_string()))?;
    Ok(decompressed)
}
