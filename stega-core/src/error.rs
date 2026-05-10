use thiserror::Error;
use serde::{Serialize, Deserialize};

#[derive(Debug, Error, Serialize, Deserialize)]
pub enum StegaError {
    #[error("Document too large: need {needed} bytes, only {available} available")]
    CapacityExceeded { needed: usize, available: usize },
    
    #[error("Wrong password or this image contains no hidden data")]
    WrongPassword,
    
    #[error("This image does not appear to contain a StegaShare payload")]
    NoPayload,
    
    #[error("The payload appears corrupted. Was the image edited or re-compressed?")]
    Corrupted,
    
    #[error("Unsupported image format. Use JPG, PNG, or WEBP.")]
    UnsupportedFormat,
    
    #[error("Image processing error: {0}")]
    ImageError(String),
    
    #[error("Encryption error: {0}")]
    EncryptionError(String),
    
    #[error("Compression error: {0}")]
    CompressionError(String),
    
    #[error("IO error: {0}")]
    IoError(String),
}

impl From<image::ImageError> for StegaError {
    fn from(err: image::ImageError) -> Self {
        Self::ImageError(err.to_string())
    }
}

impl From<std::io::Error> for StegaError {
    fn from(err: std::io::Error) -> Self {
        Self::IoError(err.to_string())
    }
}
