use std::time::{Duration, Instant};

use keyring::Entry;
use serde::{Deserialize, Serialize};
use vedict_core::{default_prompt, Domain, TargetLanguage};

pub const KEYCHAIN_SERVICE: &str = "dev.vedict.app";
pub const PROMPT_VAR_WORD: &str = "{{word}}";
pub const PROMPT_VAR_TARGET_LANG: &str = "{{targetLang}}";
pub const PROMPT_VAR_DOMAIN: &str = "{{domain}}";
pub const PROMPT_VAR_STANDARD: &str = "{{standard}}";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AiProvider {
    Openai,
    Anthropic,
    Gemini,
    Openrouter,
    Custom,
}

impl AiProvider {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Openai => "openai",
            Self::Anthropic => "anthropic",
            Self::Gemini => "gemini",
            Self::Openrouter => "openrouter",
            Self::Custom => "custom",
        }
    }

    pub fn parse(value: &str) -> Result<Self, AiError> {
        match value {
            "openai" => Ok(Self::Openai),
            "anthropic" => Ok(Self::Anthropic),
            "gemini" => Ok(Self::Gemini),
            "openrouter" => Ok(Self::Openrouter),
            "custom" => Ok(Self::Custom),
            other => Err(AiError::Invalid(format!("provider {other}"))),
        }
    }

    pub fn default_base_url(self) -> &'static str {
        match self {
            Self::Openai => "https://api.openai.com/v1/chat/completions",
            Self::Anthropic => "https://api.anthropic.com/v1/messages",
            Self::Gemini => "https://generativelanguage.googleapis.com/v1beta",
            Self::Openrouter => "https://openrouter.ai/api/v1/chat/completions",
            Self::Custom => "http://127.0.0.1:11434/v1/chat/completions",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExplainRequest {
    pub word: String,
    pub target_lang: TargetLanguage,
    pub domain: Domain,
    pub standard: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExplainResult {
    pub meaning: String,
    pub summary: String,
    pub example_en: String,
    pub example_loc: String,
    pub caution: String,
    pub latency_ms: u64,
    pub tokens_used: u64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProviderConfig {
    pub provider: String,
    pub model: String,
    pub base_url: String,
    pub temperature: f64,
    pub custom_prompt: String,
}

pub trait AiProviderClient {
    fn provider(&self) -> AiProvider;
    fn explain(&self, request: &ExplainRequest) -> Result<ExplainResult, AiError>;
}

#[derive(Debug, thiserror::Error)]
pub enum AiError {
    #[error("provider is not configured")]
    NotConfigured,
    #[error("keychain error: {0}")]
    Keychain(String),
    #[error("http error: {0}")]
    Http(String),
    #[error("invalid payload: {0}")]
    Invalid(String),
}

pub struct HttpAiClient {
    config: ProviderConfig,
    provider: AiProvider,
}

impl HttpAiClient {
    pub fn from_config(config: ProviderConfig) -> Result<Self, AiError> {
        let provider = AiProvider::parse(&config.provider)?;
        Ok(Self { config, provider })
    }
}

impl AiProviderClient for HttpAiClient {
    fn provider(&self) -> AiProvider {
        self.provider
    }

    fn explain(&self, request: &ExplainRequest) -> Result<ExplainResult, AiError> {
        let key = load_api_key(self.provider.as_str())?;
        if key.is_empty() {
            return Err(AiError::NotConfigured);
        }
        let prompt = render_prompt(&self.config.custom_prompt, request);
        dispatch(self.provider, &self.config, &key, &prompt)
    }
}

pub fn render_prompt(template: &str, request: &ExplainRequest) -> String {
    template
        .replace(PROMPT_VAR_WORD, &request.word)
        .replace(PROMPT_VAR_TARGET_LANG, request.target_lang.as_str())
        .replace(PROMPT_VAR_DOMAIN, request.domain.as_str())
        .replace(
            PROMPT_VAR_STANDARD,
            request.standard.as_deref().unwrap_or(""),
        )
}

pub fn mask_api_key(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.len() <= 8 {
        return "••••".into();
    }
    format!("{}••••{}", &trimmed[..3], &trimmed[trimmed.len() - 4..])
}

pub fn store_api_key(provider: &str, raw: &str) -> Result<String, AiError> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err(AiError::Invalid("api key is empty".into()));
    }
    let entry = Entry::new(KEYCHAIN_SERVICE, provider).map_err(keychain_err)?;
    entry.set_password(trimmed).map_err(keychain_err)?;
    Ok(mask_api_key(trimmed))
}

pub fn load_api_key(provider: &str) -> Result<String, AiError> {
    let entry = Entry::new(KEYCHAIN_SERVICE, provider).map_err(keychain_err)?;
    match entry.get_password() {
        Ok(value) => Ok(value),
        Err(keyring::Error::NoEntry) => Ok(String::new()),
        Err(err) => Err(keychain_err(err)),
    }
}

pub fn delete_api_key(provider: &str) -> Result<(), AiError> {
    let entry = Entry::new(KEYCHAIN_SERVICE, provider).map_err(keychain_err)?;
    match entry.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(err) => Err(keychain_err(err)),
    }
}

pub fn masked_api_key(provider: &str) -> Result<Option<String>, AiError> {
    let raw = load_api_key(provider)?;
    if raw.is_empty() {
        Ok(None)
    } else {
        Ok(Some(mask_api_key(&raw)))
    }
}

pub fn test_connection(config: &ProviderConfig) -> Result<String, AiError> {
    let provider = AiProvider::parse(&config.provider)?;
    let key = load_api_key(provider.as_str())?;
    if key.is_empty() {
        return Err(AiError::NotConfigured);
    }
    let started = Instant::now();
    let _ = dispatch(
        provider,
        config,
        &key,
        "Reply with the single JSON object {\"meaning\":\"ok\",\"summary\":\"ok\",\"exampleEn\":\"ok\",\"exampleLoc\":\"ok\",\"caution\":\"ok\"}.",
    )?;
    Ok(format!(
        "Sẵn sàng · {} · {} · {} ms",
        provider.as_str(),
        config.model,
        started.elapsed().as_millis()
    ))
}

pub fn default_provider_config(provider: AiProvider) -> ProviderConfig {
    ProviderConfig {
        provider: provider.as_str().into(),
        model: match provider {
            AiProvider::Openai => "gpt-4.1-mini".into(),
            AiProvider::Anthropic => "claude-3-5-haiku-latest".into(),
            AiProvider::Gemini => "gemini-2.0-flash".into(),
            AiProvider::Openrouter => "openai/gpt-4.1-mini".into(),
            AiProvider::Custom => "llama3.1".into(),
        },
        base_url: provider.default_base_url().into(),
        temperature: 0.3,
        custom_prompt: default_prompt("deep"),
    }
}

fn dispatch(
    provider: AiProvider,
    config: &ProviderConfig,
    key: &str,
    prompt: &str,
) -> Result<ExplainResult, AiError> {
    let client = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(|err| AiError::Http(err.to_string()))?;
    let started = Instant::now();
    let (text, tokens) = match provider {
        AiProvider::Anthropic => anthropic(&client, config, key, prompt)?,
        AiProvider::Gemini => gemini(&client, config, key, prompt)?,
        _ => openai_compatible(&client, config, key, prompt)?,
    };
    let mut parsed = parse_explain_text(&text)?;
    parsed.latency_ms = started.elapsed().as_millis() as u64;
    parsed.tokens_used = tokens;
    Ok(parsed)
}

fn openai_compatible(
    client: &reqwest::blocking::Client,
    config: &ProviderConfig,
    key: &str,
    prompt: &str,
) -> Result<(String, u64), AiError> {
    let body = serde_json::json!({
        "model": config.model,
        "temperature": config.temperature,
        "messages": [{ "role": "user", "content": prompt }]
    });
    let response = client
        .post(&config.base_url)
        .bearer_auth(key)
        .json(&body)
        .send()
        .map_err(|err| AiError::Http(sanitize_http(&err.to_string())))?;
    let status = response.status();
    let json: serde_json::Value = response
        .json()
        .map_err(|err| AiError::Http(sanitize_http(&err.to_string())))?;
    if !status.is_success() {
        return Err(AiError::Http(format!("status {status}")));
    }
    let text = json["choices"][0]["message"]["content"]
        .as_str()
        .unwrap_or("")
        .to_string();
    let tokens = json["usage"]["total_tokens"].as_u64().unwrap_or(0);
    Ok((text, tokens))
}

fn anthropic(
    client: &reqwest::blocking::Client,
    config: &ProviderConfig,
    key: &str,
    prompt: &str,
) -> Result<(String, u64), AiError> {
    let body = serde_json::json!({
        "model": config.model,
        "max_tokens": 800,
        "temperature": config.temperature,
        "messages": [{ "role": "user", "content": prompt }]
    });
    let response = client
        .post(&config.base_url)
        .header("x-api-key", key)
        .header("anthropic-version", "2023-06-01")
        .json(&body)
        .send()
        .map_err(|err| AiError::Http(sanitize_http(&err.to_string())))?;
    let status = response.status();
    let json: serde_json::Value = response
        .json()
        .map_err(|err| AiError::Http(sanitize_http(&err.to_string())))?;
    if !status.is_success() {
        return Err(AiError::Http(format!("status {status}")));
    }
    let text = json["content"][0]["text"]
        .as_str()
        .unwrap_or("")
        .to_string();
    let tokens = json["usage"]["input_tokens"].as_u64().unwrap_or(0)
        + json["usage"]["output_tokens"].as_u64().unwrap_or(0);
    Ok((text, tokens))
}

fn gemini(
    client: &reqwest::blocking::Client,
    config: &ProviderConfig,
    key: &str,
    prompt: &str,
) -> Result<(String, u64), AiError> {
    let url = format!(
        "{}/models/{}:generateContent?key={}",
        config.base_url.trim_end_matches('/'),
        config.model,
        key
    );
    let body = serde_json::json!({
        "contents": [{ "parts": [{ "text": prompt }] }],
        "generationConfig": { "temperature": config.temperature }
    });
    let response = client
        .post(&url)
        .json(&body)
        .send()
        .map_err(|_| AiError::Http("gemini request failed".into()))?;
    let status = response.status();
    let json: serde_json::Value = response
        .json()
        .map_err(|_| AiError::Http("gemini response was not json".into()))?;
    if !status.is_success() {
        return Err(AiError::Http(format!("status {status}")));
    }
    let text = json["candidates"][0]["content"]["parts"][0]["text"]
        .as_str()
        .unwrap_or("")
        .to_string();
    let tokens = json["usageMetadata"]["totalTokenCount"].as_u64().unwrap_or(0);
    Ok((text, tokens))
}

pub fn parse_explain_text(raw: &str) -> Result<ExplainResult, AiError> {
    let trimmed = raw.trim();
    let json_text = trimmed
        .strip_prefix("```json")
        .or_else(|| trimmed.strip_prefix("```"))
        .map(|value| value.trim().trim_end_matches("```").trim())
        .unwrap_or(trimmed);
    if let Ok(value) = serde_json::from_str::<serde_json::Value>(json_text) {
        return Ok(ExplainResult {
            meaning: string_field(&value, &["meaning"]),
            summary: string_field(&value, &["summary"]),
            example_en: string_field(&value, &["exampleEn", "example_en"]),
            example_loc: string_field(&value, &["exampleLoc", "example_loc"]),
            caution: string_field(&value, &["caution"]),
            latency_ms: 0,
            tokens_used: 0,
        });
    }
    Ok(ExplainResult {
        meaning: trimmed.lines().next().unwrap_or(trimmed).to_string(),
        summary: trimmed.to_string(),
        example_en: String::new(),
        example_loc: String::new(),
        caution: String::new(),
        latency_ms: 0,
        tokens_used: 0,
    })
}

fn string_field(value: &serde_json::Value, keys: &[&str]) -> String {
    keys.iter()
        .find_map(|key| value.get(*key).and_then(|item| item.as_str()))
        .unwrap_or("")
        .to_string()
}

fn sanitize_http(message: &str) -> String {
    if message.contains("key=") || message.contains("Bearer") {
        "provider request failed".into()
    } else {
        message.to_string()
    }
}

fn keychain_err(err: keyring::Error) -> AiError {
    AiError::Keychain(err.to_string())
}

pub fn crate_name() -> &'static str {
    "vedict-ai"
}

#[cfg(test)]
mod tests {
    use super::*;
    use vedict_core::{Domain, TargetLanguage};

    #[test]
    fn interpolates_prompt_variables() {
        let prompt = render_prompt(
            "Explain {{word}} in {{targetLang}} for {{domain}} using {{standard}}",
            &ExplainRequest {
                word: "idempotent".into(),
                target_lang: TargetLanguage::Vi,
                domain: Domain::Tech,
                standard: Some("RFC".into()),
            },
        );
        assert_eq!(prompt, "Explain idempotent in vi for tech using RFC");
    }

    #[test]
    fn masks_api_keys_without_revealing_full_secret() {
        let masked = mask_api_key("sk-proj-secret-value-9f2a");
        assert!(masked.contains("••••"));
        assert!(!masked.contains("secret-value"));
        assert!(masked.starts_with("sk-"));
        assert!(masked.ends_with("9f2a"));
    }

    #[test]
    fn parses_structured_explain_json() {
        let parsed = parse_explain_text(
            r#"{"meaning":"Tính lũy đẳng","summary":"Lặp lại không đổi kết quả.","exampleEn":"Retry the call.","exampleLoc":"Thử lại lời gọi.","caution":"Không nhầm với idempotency token."}"#,
        )
        .unwrap();
        assert_eq!(parsed.meaning, "Tính lũy đẳng");
        assert_eq!(parsed.example_en, "Retry the call.");
    }

    #[test]
    fn keychain_roundtrip_skips_when_unavailable() {
        let provider = format!(
            "test-{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        );
        match store_api_key(&provider, "sk-test-key-value-1234") {
            Ok(masked) => {
                assert!(masked.contains("••••"));
                assert_eq!(load_api_key(&provider).unwrap(), "sk-test-key-value-1234");
                delete_api_key(&provider).unwrap();
            }
            Err(err) => {
                eprintln!("[WARN] keychain unavailable: {err}");
            }
        }
    }
}
