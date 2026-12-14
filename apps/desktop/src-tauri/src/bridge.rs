use std::net::SocketAddr;
use std::path::Path;
use std::sync::{Arc, Mutex};
use std::time::Instant;

use axum::extract::{Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use tower_http::cors::{AllowOrigin, CorsLayer};
use vedict_ai::{HttpAiClient, ProviderConfig};
use vedict_core::{
    AppSettings, ContributionDraft, ContributionRecord, Dictionary, Domain, DomainScope, SearchHit,
    SearchQuery, TargetLanguage,
};

pub const BRIDGE_ADDR: &str = "127.0.0.1:47821";

#[derive(Clone)]
pub struct BridgeState {
    pub db: Arc<Mutex<Dictionary>>,
    pub token: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct HealthResponse {
    ok: bool,
    version: &'static str,
    elapsed_ms: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ScopeResponse {
    default_target_lang: String,
    default_domain: String,
    theme_mode: String,
    theme_preset: String,
    accent: String,
    ui_font: String,
    ai_enabled: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SearchParams {
    text: Option<String>,
    target_lang: Option<String>,
    domain: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SearchResponse {
    hits: Vec<SearchHit>,
    elapsed_ms: f64,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ExplainBody {
    word: String,
    target_lang: String,
    domain: String,
    standard: Option<String>,
}

pub fn load_or_create_token(dir: &Path) -> Result<String, String> {
    let path = dir.join("bridge.token");
    if path.exists() {
        return std::fs::read_to_string(&path)
            .map(|value| value.trim().to_string())
            .map_err(|err| err.to_string());
    }
    let mut bytes = [0u8; 16];
    getrandom_bytes(&mut bytes)?;
    let token = bytes.iter().map(|byte| format!("{byte:02x}")).collect::<String>();
    std::fs::write(&path, &token).map_err(|err| err.to_string())?;
    Ok(token)
}

fn getrandom_bytes(buf: &mut [u8]) -> Result<(), String> {
    use std::io::Read;
    std::fs::File::open("/dev/urandom")
        .and_then(|mut file| file.read_exact(buf))
        .map_err(|err| err.to_string())
}

pub fn origin_allowed(origin: Option<&str>) -> bool {
    match origin {
        Some(value) => {
            value.starts_with("chrome-extension://")
                || value.starts_with("moz-extension://")
                || value.starts_with("safari-web-extension://")
        }
        None => false,
    }
}

pub fn token_ok(expected: &str, provided: Option<&str>) -> bool {
    provided.is_some_and(|value| value == expected)
}

fn authorize(state: &BridgeState, headers: &HeaderMap) -> Result<(), StatusCode> {
    let origin = headers
        .get("origin")
        .and_then(|value| value.to_str().ok());
    let token = headers
        .get("x-vedict-token")
        .and_then(|value| value.to_str().ok());
    if origin_allowed(origin) && token_ok(&state.token, token) {
        Ok(())
    } else {
        Err(StatusCode::UNAUTHORIZED)
    }
}

fn lock_db(state: &BridgeState) -> Result<std::sync::MutexGuard<'_, Dictionary>, StatusCode> {
    state
        .db
        .lock()
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)
}

async fn health(
    State(state): State<BridgeState>,
    headers: HeaderMap,
) -> Result<Json<HealthResponse>, StatusCode> {
    authorize(&state, &headers)?;
    let started = Instant::now();
    drop(lock_db(&state)?);
    Ok(Json(HealthResponse {
        ok: true,
        version: "2.0",
        elapsed_ms: started.elapsed().as_secs_f64() * 1000.0,
    }))
}

async fn scope(
    State(state): State<BridgeState>,
    headers: HeaderMap,
) -> Result<Json<ScopeResponse>, StatusCode> {
    authorize(&state, &headers)?;
    let settings = load_settings(&state)?;
    Ok(Json(ScopeResponse {
        default_target_lang: settings.default_target_lang.as_str().into(),
        default_domain: settings.default_domain.as_str().into(),
        theme_mode: settings.theme_mode,
        theme_preset: settings.theme_preset,
        accent: settings.accent,
        ui_font: settings.ui_font,
        ai_enabled: settings.ai_byok.enabled,
    }))
}

async fn search(
    State(state): State<BridgeState>,
    headers: HeaderMap,
    Query(params): Query<SearchParams>,
) -> Result<Json<SearchResponse>, StatusCode> {
    authorize(&state, &headers)?;
    let query = SearchQuery {
        text: params.text.unwrap_or_default(),
        target_lang: TargetLanguage::parse(params.target_lang.as_deref().unwrap_or("vi"))
            .map_err(|_| StatusCode::BAD_REQUEST)?,
        domain: DomainScope::parse(params.domain.as_deref().unwrap_or("all"))
            .map_err(|_| StatusCode::BAD_REQUEST)?,
    };
    let db = lock_db(&state)?;
    let (hits, elapsed_ms) = db.search(&query).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(SearchResponse { hits, elapsed_ms }))
}

async fn explain(
    State(state): State<BridgeState>,
    headers: HeaderMap,
    Json(body): Json<ExplainBody>,
) -> Result<Json<vedict_ai::ExplainResult>, StatusCode> {
    authorize(&state, &headers)?;
    let settings = load_settings(&state)?;
    if !settings.ai_byok.enabled {
        return Err(StatusCode::PRECONDITION_FAILED);
    }
    let request = vedict_ai::ExplainRequest {
        word: body.word,
        target_lang: TargetLanguage::parse(&body.target_lang).map_err(|_| StatusCode::BAD_REQUEST)?,
        domain: Domain::parse(&body.domain).map_err(|_| StatusCode::BAD_REQUEST)?,
        standard: body.standard,
    };
    let config = ProviderConfig {
        provider: settings.ai_byok.provider,
        model: settings.ai_byok.model,
        base_url: settings.ai_byok.base_url,
        temperature: settings.ai_byok.temperature,
        custom_prompt: settings.ai_byok.custom_prompt,
    };
    let result = tokio::task::spawn_blocking(move || {
        HttpAiClient::from_config(config)
            .and_then(|client| vedict_ai::AiProviderClient::explain(&client, &request))
    })
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    .map_err(|_| StatusCode::BAD_GATEWAY)?;
    Ok(Json(result))
}

async fn contributions(
    State(state): State<BridgeState>,
    headers: HeaderMap,
    Json(draft): Json<ContributionDraft>,
) -> Result<Json<ContributionRecord>, StatusCode> {
    authorize(&state, &headers)?;
    let db = lock_db(&state)?;
    db.submit_contribution(draft)
        .map(Json)
        .map_err(|_| StatusCode::BAD_REQUEST)
}

fn load_settings(state: &BridgeState) -> Result<AppSettings, StatusCode> {
    lock_db(state)?
        .load_settings()
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .ok_or(StatusCode::INTERNAL_SERVER_ERROR)
}

pub async fn serve(state: BridgeState) {
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::predicate(|origin, _| {
            origin
                .to_str()
                .ok()
                .is_some_and(|value| origin_allowed(Some(value)))
        }))
        .allow_methods([
            axum::http::Method::GET,
            axum::http::Method::POST,
            axum::http::Method::OPTIONS,
        ])
        .allow_headers([
            axum::http::header::CONTENT_TYPE,
            axum::http::HeaderName::from_static("x-vedict-token"),
        ]);

    let app = Router::new()
        .route("/health", get(health))
        .route("/scope", get(scope))
        .route("/search", get(search))
        .route("/ai/explain", post(explain))
        .route("/contributions", post(contributions))
        .layer(cors)
        .with_state(state);

    let addr: SocketAddr = BRIDGE_ADDR.parse().expect("bridge addr");
    match tokio::net::TcpListener::bind(addr).await {
        Ok(listener) => {
            eprintln!("[INFO] localhost bridge listening on {BRIDGE_ADDR}");
            if let Err(err) = axum::serve(listener, app).await {
                eprintln!("[ERR] localhost bridge stopped: {err}");
            }
        }
        Err(err) => eprintln!("[ERR] localhost bridge bind failed: {err}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_extension_origins_and_matching_token() {
        assert!(origin_allowed(Some("chrome-extension://abcdefghijklmnop")));
        assert!(!origin_allowed(Some("https://evil.example")));
        assert!(!origin_allowed(None));
        assert!(token_ok("abc", Some("abc")));
        assert!(!token_ok("abc", Some("zzz")));
    }
}
