use serde::{Deserialize, Serialize};

use crate::{ContributionStatus, ContributionType, Domain, DomainScope, TargetLanguage};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiByokConfig {
    pub enabled: bool,
    pub provider: String,
    pub model: String,
    #[serde(default)]
    pub api_key_masked: Option<String>,
    pub base_url: String,
    pub temperature: f64,
    pub auto_explain: bool,
    pub prompt_preset: String,
    pub custom_prompt: String,
}

impl Default for AiByokConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            provider: "openai".into(),
            model: "gpt-4.1-mini".into(),
            api_key_masked: None,
            base_url: "https://api.openai.com/v1/chat/completions".into(),
            temperature: 0.3,
            auto_explain: false,
            prompt_preset: "deep".into(),
            custom_prompt: default_prompt("deep"),
        }
    }
}

pub fn default_prompt(preset: &str) -> String {
    match preset {
        "concise" => {
            "Explain {{word}} in {{targetLang}} for the {{domain}} domain. Return JSON with keys meaning, summary, exampleEn, exampleLoc, caution. Keep it short. Standard: {{standard}}.".into()
        }
        "pitfall" => {
            "Explain {{word}} in {{targetLang}} for {{domain}}. Focus on translation pitfalls versus nearby terms. Return JSON with keys meaning, summary, exampleEn, exampleLoc, caution. Standard: {{standard}}.".into()
        }
        _ => {
            "Explain the English term {{word}} in {{targetLang}} for the {{domain}} domain. Return JSON only with keys meaning, summary, exampleEn, exampleLoc, caution. Standard: {{standard}}.".into()
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub theme_mode: String,
    pub theme_preset: String,
    pub accent: String,
    pub density: String,
    pub radius: String,
    pub ui_font: String,
    pub ui_language: String,
    pub default_target_lang: TargetLanguage,
    pub default_domain: DomainScope,
    pub inherit_settings_scope: bool,
    pub startup_screen: String,
    #[serde(default)]
    pub ai_byok: AiByokConfig,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            theme_mode: "light".into(),
            theme_preset: "macos-classic".into(),
            accent: "blue".into(),
            density: "standard".into(),
            radius: "default".into(),
            ui_font: "open-sans".into(),
            ui_language: "vi".into(),
            default_target_lang: TargetLanguage::Vi,
            default_domain: DomainScope::All,
            inherit_settings_scope: true,
            startup_screen: "home".into(),
            ai_byok: AiByokConfig::default(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemConfigExportV2 {
    pub schema_version: String,
    pub app: String,
    pub appearance: ExportAppearance,
    pub localization: ExportLocalization,
    pub scope: ExportScope,
    pub ai_byok: AiByokConfig,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportAppearance {
    pub theme: String,
    pub reading_size: String,
    pub reading_family: String,
    pub display_mode: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportLocalization {
    pub ui_language: String,
    pub source_language: String,
    pub default_target_language: TargetLanguage,
    pub active_target_language: TargetLanguage,
    pub supported_target_languages: Vec<TargetLanguage>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportScope {
    pub default_domain: DomainScope,
    pub active_domain: DomainScope,
    pub inherit_settings_scope: bool,
    pub is_temporarily_overridden: bool,
}

impl AppSettings {
    pub fn export_v2(
        &self,
        active_target_lang: TargetLanguage,
        active_domain: DomainScope,
        overridden: bool,
    ) -> SystemConfigExportV2 {
        SystemConfigExportV2 {
            schema_version: "2.0".into(),
            app: "vedict".into(),
            appearance: ExportAppearance {
                theme: if self.theme_mode == "dark" {
                    "dark".into()
                } else {
                    "light".into()
                },
                reading_size: "standard".into(),
                reading_family: "serif".into(),
                display_mode: "bilingual".into(),
            },
            localization: ExportLocalization {
                ui_language: self.ui_language.clone(),
                source_language: "en".into(),
                default_target_language: self.default_target_lang,
                active_target_language: active_target_lang,
                supported_target_languages: TargetLanguage::all().to_vec(),
            },
            scope: ExportScope {
                default_domain: self.default_domain,
                active_domain,
                inherit_settings_scope: self.inherit_settings_scope,
                is_temporarily_overridden: overridden,
            },
            ai_byok: self.ai_byok.clone(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContributionRecord {
    pub id: String,
    #[serde(rename = "type")]
    pub kind: ContributionType,
    pub target_term_id: Option<String>,
    pub status: ContributionStatus,
    pub word: String,
    pub ipa: Option<String>,
    pub source_lang: String,
    pub target_lang: TargetLanguage,
    pub domain: Domain,
    pub proposed_meaning: String,
    pub definition: String,
    pub example: Option<String>,
    pub standard: Option<String>,
    pub author: String,
    pub likes: Option<i64>,
    pub review_note: Option<String>,
    pub merged_term_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContributionDraft {
    pub word: String,
    pub ipa: Option<String>,
    pub target_lang: TargetLanguage,
    pub domain: Domain,
    pub proposed_meaning: String,
    pub definition: String,
    pub example: Option<String>,
    pub standard: Option<String>,
    pub author: String,
}
