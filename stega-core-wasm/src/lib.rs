use wasm_bindgen::prelude::*;
use stega_core::{pipeline, validator};
use serde_wasm_bindgen;

#[wasm_bindgen]
pub fn init_stega() {
    console_error_panic_hook::set_once();
}

#[wasm_bindgen]
pub fn embed_wasm(
    image: &[u8], 
    document: &[u8], 
    filename: &str, 
    password: &str
) -> Result<Vec<u8>, JsValue> {
    pipeline::full_embed(image, document, filename, password)
        .map_err(|e| JsValue::from_str(&e.to_string()))
}

#[wasm_bindgen]
pub fn extract_wasm(
    image: &[u8], 
    password: &str
) -> Result<JsValue, JsValue> {
    let result = pipeline::full_extract(image, password)
        .map_err(|e| JsValue::from_str(&e.to_string()))?;
    
    serde_wasm_bindgen::to_value(&result)
        .map_err(|e| JsValue::from_str(&e.to_string()))
}

#[wasm_bindgen]
pub fn check_capacity_wasm(
    image: &[u8], 
    document: &[u8]
) -> Result<JsValue, JsValue> {
    let info = validator::check_capacity(image, document)
        .map_err(|e| JsValue::from_str(&e.to_string()))?;
    
    serde_wasm_bindgen::to_value(&info)
        .map_err(|e| JsValue::from_str(&e.to_string()))
}
