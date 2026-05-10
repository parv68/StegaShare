use stega_core::{pipeline, validator, CapacityInfo, ExtractResult};

#[tauri::command]
async fn embed_file(
    image: Vec<u8>, 
    document: Vec<u8>,
    filename: String, 
    password: String
) -> Result<Vec<u8>, String> {
    pipeline::full_embed(&image, &document, &filename, &password)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn extract_file(
    image: Vec<u8>, 
    password: String
) -> Result<ExtractResult, String> {
    pipeline::full_extract(&image, &password)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn check_capacity(
    image: Vec<u8>, 
    document: Vec<u8>
) -> Result<CapacityInfo, String> {
    validator::check_capacity(&image, &document)
        .map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_log::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            embed_file, 
            extract_file, 
            check_capacity
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
