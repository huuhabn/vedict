use serde::{Deserialize, Serialize};

mod engine;
mod seed;
mod settings;

pub use engine::{Dictionary, IndexStats, PackRecord};
pub use settings::{
    default_prompt, AiByokConfig, AppSettings, ContributionDraft, ContributionRecord,
    SystemConfigExportV2,
};

#[derive(Debug, thiserror::Error)]
pub enum CoreError {
    #[error("sqlite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("json error: {0}")]
    Json(#[from] serde_json::Error),
    #[error("invalid value: {0}")]
    InvalidValue(String),
}

pub const SCHEMA_VERSION: &str = "2.0";
pub const FTS_TOKENIZER: &str = "unicode61 remove_diacritics 2";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TargetLanguage {
    Vi,
    Ja,
    Zh,
    Ko,
    Fr,
    De,
}

impl TargetLanguage {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Vi => "vi",
            Self::Ja => "ja",
            Self::Zh => "zh",
            Self::Ko => "ko",
            Self::Fr => "fr",
            Self::De => "de",
        }
    }

    pub fn parse(value: &str) -> Result<Self, CoreError> {
        match value {
            "vi" => Ok(Self::Vi),
            "ja" => Ok(Self::Ja),
            "zh" => Ok(Self::Zh),
            "ko" => Ok(Self::Ko),
            "fr" => Ok(Self::Fr),
            "de" => Ok(Self::De),
            other => Err(CoreError::InvalidValue(format!("target language {other}"))),
        }
    }

    pub fn all() -> [Self; 6] {
        [Self::Vi, Self::Ja, Self::Zh, Self::Ko, Self::Fr, Self::De]
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Domain {
    Tech,
    Medical,
    Legal,
    Finance,
    Engineering,
}

impl Domain {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Tech => "tech",
            Self::Medical => "medical",
            Self::Legal => "legal",
            Self::Finance => "finance",
            Self::Engineering => "engineering",
        }
    }

    pub fn parse(value: &str) -> Result<Self, CoreError> {
        match value {
            "tech" => Ok(Self::Tech),
            "medical" => Ok(Self::Medical),
            "legal" => Ok(Self::Legal),
            "finance" => Ok(Self::Finance),
            "engineering" => Ok(Self::Engineering),
            other => Err(CoreError::InvalidValue(format!("domain {other}"))),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DomainScope {
    All,
    Tech,
    Medical,
    Legal,
    Finance,
    Engineering,
}

impl DomainScope {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::All => "all",
            Self::Tech => "tech",
            Self::Medical => "medical",
            Self::Legal => "legal",
            Self::Finance => "finance",
            Self::Engineering => "engineering",
        }
    }

    pub fn parse(value: &str) -> Result<Self, CoreError> {
        match value {
            "all" => Ok(Self::All),
            "tech" => Ok(Self::Tech),
            "medical" => Ok(Self::Medical),
            "legal" => Ok(Self::Legal),
            "finance" => Ok(Self::Finance),
            "engineering" => Ok(Self::Engineering),
            other => Err(CoreError::InvalidValue(format!("domain scope {other}"))),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ContributionType {
    NewTerm,
    TranslationEdit,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ContributionStatus {
    Pending,
    Approved,
    Rejected,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Term {
    pub id: String,
    pub headword: String,
    pub source_lang: String,
    pub domain: Domain,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TermTranslation {
    pub term_id: String,
    pub target_lang: TargetLanguage,
    pub meaning: String,
    pub definition: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchQuery {
    pub text: String,
    pub target_lang: TargetLanguage,
    pub domain: DomainScope,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchHit {
    pub term: Term,
    pub translation: TermTranslation,
    pub rank: f64,
}

pub fn sqlite_engine() -> &'static str {
    rusqlite::version()
}

pub fn schema_json() -> Result<String, CoreError> {
    Ok(serde_json::to_string(&SCHEMA_VERSION)?)
}

pub fn schema_sql() -> &'static str {
    engine::SCHEMA_SQL
}

pub fn crate_name() -> &'static str {
    "vedict-core"
}
