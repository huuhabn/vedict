use std::sync::{Arc, Mutex};

mod bridge;

use tauri::{AppHandle, Manager, State};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use vedict_ai::{
    delete_api_key, masked_api_key, store_api_key, test_connection, ExplainRequest, ExplainResult,
    HttpAiClient, ProviderConfig,
};
use vedict_core::{
    AppSettings, ContributionDraft, ContributionRecord, Dictionary, Domain, DomainScope, IndexStats,
    PackRecord, SearchHit, SearchQuery, SystemConfigExportV2, TargetLanguage,
};
use vedict_packs::extract_vdict;

struct AppState {
    db: Arc<Mutex<Dictionary>>,
    bridge_token: String,
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct BridgeStatus {
    url: String,
    token: String,
    listening: bool,
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct SearchResponse {
    hits: Vec<SearchHit>,
    elapsed_ms: f64,
    stats: IndexStats,
}

#[tauri::command]
fn ping() -> &'static str {
    "vedict"
}

#[tauri::command]
fn get_bridge_status(state: State<AppState>) -> BridgeStatus {
    BridgeStatus {
        url: format!("http://{}", bridge::BRIDGE_ADDR),
        token: state.bridge_token.clone(),
        listening: true,
    }
}

#[tauri::command]
fn search_terms(state: State<AppState>, query: SearchQuery) -> Result<SearchResponse, String> {
    let db = lock_db(&state)?;
    let (hits, elapsed_ms) = db.search(&query).map_err(|err| err.to_string())?;
    let stats = db.stats(elapsed_ms).map_err(|err| err.to_string())?;
    Ok(SearchResponse {
        hits,
        elapsed_ms,
        stats,
    })
}

#[tauri::command]
fn get_term_hit(
    state: State<AppState>,
    term_id: String,
    target_lang: String,
) -> Result<Option<SearchHit>, String> {
    let db = lock_db(&state)?;
    let lang = TargetLanguage::parse(&target_lang).map_err(|err| err.to_string())?;
    db.get_hit(&term_id, lang).map_err(|err| err.to_string())
}

#[tauri::command]
fn get_index_stats(state: State<AppState>) -> Result<IndexStats, String> {
    lock_db(&state)?.stats(0.0).map_err(|err| err.to_string())
}

#[tauri::command]
fn get_settings(state: State<AppState>) -> Result<AppSettings, String> {
    let mut settings = lock_db(&state)?
        .load_settings()
        .map_err(|err| err.to_string())?
        .ok_or_else(|| "[ERR] settings missing".to_string())?;
    settings.ai_byok.api_key_masked =
        masked_api_key(&settings.ai_byok.provider).map_err(|err| err.to_string())?;
    Ok(settings)
}

#[tauri::command]
fn save_settings(state: State<AppState>, mut settings: AppSettings) -> Result<AppSettings, String> {
    settings.ai_byok.api_key_masked =
        masked_api_key(&settings.ai_byok.provider).map_err(|err| err.to_string())?;
    let db = lock_db(&state)?;
    db.save_settings(&settings).map_err(|err| err.to_string())?;
    Ok(settings)
}

#[tauri::command]
fn save_api_key(provider: String, api_key: String) -> Result<String, String> {
    store_api_key(&provider, &api_key).map_err(|err| err.to_string())
}

#[tauri::command]
fn clear_api_key(provider: String) -> Result<(), String> {
    delete_api_key(&provider).map_err(|err| err.to_string())
}

#[tauri::command]
fn test_ai_connection(config: ProviderConfig) -> Result<String, String> {
    test_connection(&config).map_err(|err| err.to_string())
}

#[tauri::command]
async fn explain_term(
    state: State<'_, AppState>,
    request: ExplainRequest,
) -> Result<ExplainResult, String> {
    let settings = {
        let db = lock_db(&state)?;
        db.load_settings()
            .map_err(|err| err.to_string())?
            .ok_or_else(|| "[ERR] settings missing".to_string())?
    };
    if !settings.ai_byok.enabled {
        return Err("AI Explain is disabled".into());
    }
    let config = ProviderConfig {
        provider: settings.ai_byok.provider.clone(),
        model: settings.ai_byok.model.clone(),
        base_url: settings.ai_byok.base_url.clone(),
        temperature: settings.ai_byok.temperature,
        custom_prompt: settings.ai_byok.custom_prompt.clone(),
    };
    tauri::async_runtime::spawn_blocking(move || {
        HttpAiClient::from_config(config)
            .and_then(|client| vedict_ai::AiProviderClient::explain(&client, &request))
            .map_err(|err| err.to_string())
    })
    .await
    .map_err(|err| err.to_string())?
}

#[tauri::command]
fn submit_contribution(
    state: State<AppState>,
    draft: ContributionDraft,
) -> Result<ContributionRecord, String> {
    lock_db(&state)?
        .submit_contribution(draft)
        .map_err(|err| err.to_string())
}

#[tauri::command]
fn list_contributions(
    state: State<AppState>,
    status: Option<String>,
) -> Result<Vec<ContributionRecord>, String> {
    lock_db(&state)?
        .list_contributions(status.as_deref())
        .map_err(|err| err.to_string())
}

#[tauri::command]
fn review_contribution(
    state: State<AppState>,
    id: String,
    approve: bool,
    note: Option<String>,
) -> Result<ContributionRecord, String> {
    lock_db(&state)?
        .review_contribution(&id, approve, note)
        .map_err(|err| err.to_string())
}

#[tauri::command]
fn find_existing_term(
    state: State<AppState>,
    word: String,
    target_lang: String,
) -> Result<Option<SearchHit>, String> {
    let db = lock_db(&state)?;
    let Some(term) = db.find_term_by_headword(&word).map_err(|err| err.to_string())? else {
        return Ok(None);
    };
    let lang = TargetLanguage::parse(&target_lang).map_err(|err| err.to_string())?;
    db.get_hit(&term.id, lang).map_err(|err| err.to_string())
}

#[tauri::command]
fn list_packs(state: State<AppState>) -> Result<Vec<PackRecord>, String> {
    lock_db(&state)?.list_packs().map_err(|err| err.to_string())
}

#[tauri::command]
fn set_pack_enabled(state: State<AppState>, id: String, enabled: bool) -> Result<(), String> {
    lock_db(&state)?
        .set_pack_enabled(&id, enabled)
        .map_err(|err| err.to_string())
}

#[tauri::command]
fn import_vdict(app: AppHandle, state: State<AppState>, path: String) -> Result<PackRecord, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|err| err.to_string())?
        .join("packs")
        .join(format!(
            "import-{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_millis())
                .unwrap_or(0)
        ));
    let loaded = extract_vdict(std::path::Path::new(&path), &dir).map_err(|err| err.to_string())?;
    let db = lock_db(&state)?;
    db.import_pack_sqlite(
        &loaded.manifest.id,
        &loaded.manifest.name,
        &loaded.manifest.author,
        &loaded.sqlite_path,
    )
    .map_err(|err| err.to_string())?;
    db.list_packs()
        .map_err(|err| err.to_string())?
        .into_iter()
        .find(|pack| pack.id == loaded.manifest.id)
        .ok_or_else(|| "[ERR] imported pack missing".to_string())
}

#[tauri::command]
fn export_config(
    state: State<AppState>,
    active_target_lang: String,
    active_domain: String,
    overridden: bool,
) -> Result<SystemConfigExportV2, String> {
    let mut settings = get_settings(state)?;
    settings.ai_byok.api_key_masked =
        masked_api_key(&settings.ai_byok.provider).map_err(|err| err.to_string())?;
    Ok(settings.export_v2(
        TargetLanguage::parse(&active_target_lang).map_err(|err| err.to_string())?,
        DomainScope::parse(&active_domain).map_err(|err| err.to_string())?,
        overridden,
    ))
}

#[tauri::command]
fn show_spotlight(app: AppHandle) -> Result<(), String> {
    toggle_spotlight(&app, true)
}

#[tauri::command]
fn hide_spotlight(app: AppHandle) -> Result<(), String> {
    toggle_spotlight(&app, false)
}

fn lock_db<'a>(state: &'a State<'a, AppState>) -> Result<std::sync::MutexGuard<'a, Dictionary>, String> {
    state
        .db
        .lock()
        .map_err(|_| "[ERR] dictionary lock poisoned".to_string())
}

fn toggle_spotlight(app: &AppHandle, show: bool) -> Result<(), String> {
    let window = app
        .get_webview_window("spotlight")
        .ok_or_else(|| "[ERR] spotlight window missing".to_string())?;
    if show {
        window.show().map_err(|err| err.to_string())?;
        window.set_focus().map_err(|err| err.to_string())?;
    } else {
        window.hide().map_err(|err| err.to_string())?;
    }
    Ok(())
}

fn open_dictionary(app: &AppHandle) -> Result<Dictionary, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|err| err.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|err| err.to_string())?;
    Dictionary::open(dir.join("vedict.sqlite")).map_err(|err| err.to_string())
}

#[allow(dead_code)]
fn domain_or_tech(value: &str) -> Domain {
    Domain::parse(value).unwrap_or(Domain::Tech)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    eprintln!(
        "[INFO] workspace crates: {} {} {}",
        vedict_core::crate_name(),
        vedict_packs::crate_name(),
        vedict_ai::crate_name()
    );

    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let dir = app
                .path()
                .app_data_dir()
                .map_err(|err| err.to_string())?;
            std::fs::create_dir_all(&dir).map_err(|err| err.to_string())?;
            let token = bridge::load_or_create_token(&dir)?;
            let db = open_dictionary(app.handle())?;
            let shared = Arc::new(Mutex::new(db));
            app.manage(AppState {
                db: shared.clone(),
                bridge_token: token.clone(),
            });
            tauri::async_runtime::spawn(bridge::serve(bridge::BridgeState {
                db: shared,
                token,
            }));

            let shortcut = Shortcut::new(Some(Modifiers::SUPER | Modifiers::SHIFT), Code::KeyK);
            let handle = app.handle().clone();
            app.global_shortcut()
                .on_shortcut(shortcut, move |_app, _shortcut, event| {
                    if event.state == ShortcutState::Pressed {
                        if let Err(err) = toggle_spotlight(&handle, true) {
                            eprintln!("[ERR] spotlight shortcut: {err}");
                        }
                    }
                })
                .map_err(|err| err.to_string())?;
            eprintln!("[INFO] registered global shortcut Cmd+Shift+K");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            ping,
            get_bridge_status,
            search_terms,
            get_term_hit,
            get_index_stats,
            get_settings,
            save_settings,
            save_api_key,
            clear_api_key,
            test_ai_connection,
            explain_term,
            submit_contribution,
            list_contributions,
            review_contribution,
            find_existing_term,
            list_packs,
            set_pack_enabled,
            import_vdict,
            export_config,
            show_spotlight,
            hide_spotlight
        ])
        .run(tauri::generate_context!())
        .expect("[ERR] failed to run vedict desktop");
}
