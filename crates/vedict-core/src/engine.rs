use std::path::Path;
use std::time::Instant;

use rusqlite::{params, Connection, OptionalExtension};

use crate::seed::seed_dictionary;
use crate::settings::{AppSettings, ContributionDraft, ContributionRecord};
use crate::{
    ContributionStatus, ContributionType, CoreError, Domain, DomainScope, SearchHit, SearchQuery,
    TargetLanguage, Term, TermTranslation,
};

pub const SCHEMA_SQL: &str = r#"
CREATE TABLE IF NOT EXISTS terms (
  id TEXT PRIMARY KEY,
  headword TEXT NOT NULL,
  source_lang TEXT NOT NULL DEFAULT 'en',
  domain TEXT NOT NULL,
  pack_id TEXT NOT NULL DEFAULT 'core-seed'
);

CREATE TABLE IF NOT EXISTS term_translations (
  term_id TEXT NOT NULL,
  target_lang TEXT NOT NULL,
  meaning TEXT NOT NULL,
  definition TEXT NOT NULL,
  PRIMARY KEY (term_id, target_lang)
);

CREATE TABLE IF NOT EXISTS packs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  author TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  term_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS contributions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  word TEXT NOT NULL,
  target_lang TEXT NOT NULL,
  domain TEXT NOT NULL,
  payload TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE VIRTUAL TABLE IF NOT EXISTS terms_fts USING fts5(
  term_id UNINDEXED,
  target_lang UNINDEXED,
  domain UNINDEXED,
  headword,
  meaning,
  definition,
  tokenize = 'unicode61 remove_diacritics 2'
);
"#;

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IndexStats {
    pub term_count: i64,
    pub translation_count: i64,
    pub pack_count: i64,
    pub last_query_ms: f64,
}

pub struct Dictionary {
    conn: Connection,
}

impl Dictionary {
    pub fn open(path: impl AsRef<Path>) -> Result<Self, CoreError> {
        let conn = Connection::open(path)?;
        Self::from_connection(conn)
    }

    pub fn open_in_memory() -> Result<Self, CoreError> {
        let conn = Connection::open_in_memory()?;
        Self::from_connection(conn)
    }

    fn from_connection(conn: Connection) -> Result<Self, CoreError> {
        conn.execute_batch("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;")?;
        conn.execute_batch(SCHEMA_SQL)?;
        migrate_pack_id(&conn)?;
        let db = Self { conn };
        if db.term_count()? == 0 {
            seed_dictionary(&db)?;
        }
        if db.load_settings()?.is_none() {
            db.save_settings(&AppSettings::default())?;
        }
        Ok(db)
    }

    pub fn insert_term(&self, id: &str, headword: &str, domain: Domain) -> Result<(), CoreError> {
        self.insert_term_in_pack(id, headword, domain, "core-seed")
    }

    pub fn insert_term_in_pack(
        &self,
        id: &str,
        headword: &str,
        domain: Domain,
        pack_id: &str,
    ) -> Result<(), CoreError> {
        self.conn.execute(
            "INSERT OR REPLACE INTO terms (id, headword, source_lang, domain, pack_id) VALUES (?1, ?2, 'en', ?3, ?4)",
            params![id, headword, domain.as_str(), pack_id],
        )?;
        Ok(())
    }

    pub fn insert_translation(
        &self,
        term_id: &str,
        target_lang: TargetLanguage,
        meaning: &str,
        definition: &str,
    ) -> Result<(), CoreError> {
        self.conn.execute(
            "INSERT OR REPLACE INTO term_translations (term_id, target_lang, meaning, definition)
             VALUES (?1, ?2, ?3, ?4)",
            params![term_id, target_lang.as_str(), meaning, definition],
        )?;
        Ok(())
    }

    pub fn insert_pack(
        &self,
        id: &str,
        name: &str,
        author: &str,
        term_count: i64,
    ) -> Result<(), CoreError> {
        self.conn.execute(
            "INSERT OR REPLACE INTO packs (id, name, author, enabled, term_count) VALUES (?1, ?2, ?3, 1, ?4)",
            params![id, name, author, term_count],
        )?;
        Ok(())
    }

    pub fn rebuild_fts(&self) -> Result<(), CoreError> {
        self.conn.execute("DELETE FROM terms_fts", [])?;
        let mut stmt = self.conn.prepare(
            "SELECT t.id, tr.target_lang, t.domain, t.headword, tr.meaning, tr.definition
             FROM terms t
             JOIN term_translations tr ON tr.term_id = t.id",
        )?;
        let rows = stmt.query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
                row.get::<_, String>(3)?,
                row.get::<_, String>(4)?,
                row.get::<_, String>(5)?,
            ))
        })?;
        let mut insert = self.conn.prepare(
            "INSERT INTO terms_fts (term_id, target_lang, domain, headword, meaning, definition)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        )?;
        for row in rows {
            let (term_id, target_lang, domain, headword, meaning, definition) = row?;
            insert.execute(params![
                term_id,
                target_lang,
                domain,
                fold_search_text(&headword),
                fold_search_text(&meaning),
                fold_search_text(&definition)
            ])?;
        }
        Ok(())
    }

    pub fn search(&self, query: &SearchQuery) -> Result<(Vec<SearchHit>, f64), CoreError> {
        let started = Instant::now();
        let hits = if query.text.trim().is_empty() {
            self.list_terms(query.target_lang, query.domain)?
        } else {
            self.search_fts(query)?
        };
        Ok((hits, started.elapsed().as_secs_f64() * 1000.0))
    }

    pub fn get_hit(
        &self,
        term_id: &str,
        target_lang: TargetLanguage,
    ) -> Result<Option<SearchHit>, CoreError> {
        let mut stmt = self.conn.prepare(
            "SELECT t.id, t.headword, t.source_lang, t.domain, tr.meaning, tr.definition
             FROM terms t
             JOIN term_translations tr ON tr.term_id = t.id
             WHERE t.id = ?1 AND tr.target_lang = ?2",
        )?;
        let hit = stmt
            .query_row(params![term_id, target_lang.as_str()], |row| {
                map_hit(row, target_lang, 0.0)
            })
            .optional()?;
        Ok(hit)
    }

    pub fn stats(&self, last_query_ms: f64) -> Result<IndexStats, CoreError> {
        Ok(IndexStats {
            term_count: self.term_count()?,
            translation_count: self.conn.query_row(
                "SELECT COUNT(*) FROM term_translations",
                [],
                |row| row.get(0),
            )?,
            pack_count: self
                .conn
                .query_row("SELECT COUNT(*) FROM packs WHERE enabled = 1", [], |row| {
                    row.get(0)
                })?,
            last_query_ms,
        })
    }

    pub fn load_settings(&self) -> Result<Option<AppSettings>, CoreError> {
        let value: Option<String> = self
            .conn
            .query_row(
                "SELECT value FROM settings WHERE key = 'app'",
                [],
                |row| row.get(0),
            )
            .optional()?;
        match value {
            Some(json) => Ok(Some(serde_json::from_str(&json)?)),
            None => Ok(None),
        }
    }

    pub fn save_settings(&self, settings: &AppSettings) -> Result<(), CoreError> {
        let json = serde_json::to_string(settings)?;
        self.conn.execute(
            "INSERT OR REPLACE INTO settings (key, value) VALUES ('app', ?1)",
            params![json],
        )?;
        Ok(())
    }

    pub fn find_term_by_headword(&self, word: &str) -> Result<Option<Term>, CoreError> {
        let mut stmt = self.conn.prepare(
            "SELECT id, headword, source_lang, domain FROM terms WHERE lower(headword) = lower(?1) LIMIT 1",
        )?;
        let term = stmt
            .query_row(params![word], |row| {
                let domain = Domain::parse(&row.get::<_, String>(3)?).map_err(|err| {
                    rusqlite::Error::FromSqlConversionFailure(
                        3,
                        rusqlite::types::Type::Text,
                        Box::new(err),
                    )
                })?;
                Ok(Term {
                    id: row.get(0)?,
                    headword: row.get(1)?,
                    source_lang: row.get(2)?,
                    domain,
                })
            })
            .optional()?;
        Ok(term)
    }

    pub fn submit_contribution(
        &self,
        draft: ContributionDraft,
    ) -> Result<ContributionRecord, CoreError> {
        if draft.word.trim().is_empty()
            || draft.proposed_meaning.trim().is_empty()
            || draft.definition.trim().is_empty()
        {
            return Err(CoreError::InvalidValue(
                "contribution requires word, meaning, and definition".into(),
            ));
        }
        let existing = self.find_term_by_headword(draft.word.trim())?;
        let record = ContributionRecord {
            id: format!(
                "c-{}",
                std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .map(|d| d.as_nanos())
                    .unwrap_or(0)
            ),
            kind: if existing.is_some() {
                ContributionType::TranslationEdit
            } else {
                ContributionType::NewTerm
            },
            target_term_id: existing.as_ref().map(|term| term.id.clone()),
            status: ContributionStatus::Pending,
            word: draft.word.trim().to_string(),
            ipa: draft.ipa,
            source_lang: "en".into(),
            target_lang: draft.target_lang,
            domain: draft.domain,
            proposed_meaning: draft.proposed_meaning,
            definition: draft.definition,
            example: draft.example,
            standard: draft.standard,
            author: draft.author,
            likes: Some(0),
            review_note: None,
            merged_term_id: None,
        };
        self.upsert_contribution(&record)?;
        Ok(record)
    }

    pub fn list_contributions(
        &self,
        status: Option<&str>,
    ) -> Result<Vec<ContributionRecord>, CoreError> {
        let mut stmt = self
            .conn
            .prepare("SELECT payload FROM contributions ORDER BY id DESC")?;
        let rows = stmt.query_map([], |row| row.get::<_, String>(0))?;
        let mut items = Vec::new();
        for row in rows {
            let record: ContributionRecord = serde_json::from_str(&row?)?;
            if status.map(|value| record.status_str() == value).unwrap_or(true) {
                items.push(record);
            }
        }
        Ok(items)
    }

    pub fn review_contribution(
        &self,
        id: &str,
        approve: bool,
        note: Option<String>,
    ) -> Result<ContributionRecord, CoreError> {
        let mut record = self
            .load_contribution(id)?
            .ok_or_else(|| CoreError::InvalidValue(format!("contribution {id} missing")))?;
        record.review_note = note;
        let tx = self.conn.unchecked_transaction()?;
        if approve {
            let term_id = record
                .target_term_id
                .clone()
                .unwrap_or_else(|| slug_term_id(&record.word, record.domain));
            self.insert_term_in_pack(&term_id, &record.word, record.domain, "core-seed")?;
            self.insert_translation(
                &term_id,
                record.target_lang,
                &record.proposed_meaning,
                &record.definition,
            )?;
            self.rebuild_fts()?;
            record.status = ContributionStatus::Approved;
            record.merged_term_id = Some(term_id);
        } else {
            record.status = ContributionStatus::Rejected;
        }
        self.upsert_contribution(&record)?;
        tx.commit()?;
        Ok(record)
    }

    pub fn list_packs(&self) -> Result<Vec<PackRecord>, CoreError> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, author, enabled, term_count FROM packs ORDER BY name",
        )?;
        let rows = stmt.query_map([], |row| {
            Ok(PackRecord {
                id: row.get(0)?,
                name: row.get(1)?,
                author: row.get(2)?,
                enabled: row.get::<_, i64>(3)? == 1,
                term_count: row.get(4)?,
            })
        })?;
        let mut packs = Vec::new();
        for row in rows {
            packs.push(row?);
        }
        Ok(packs)
    }

    pub fn set_pack_enabled(&self, id: &str, enabled: bool) -> Result<(), CoreError> {
        self.conn.execute(
            "UPDATE packs SET enabled = ?1 WHERE id = ?2",
            params![if enabled { 1 } else { 0 }, id],
        )?;
        Ok(())
    }

    pub fn import_pack_sqlite(
        &self,
        pack_id: &str,
        name: &str,
        author: &str,
        sqlite_path: &Path,
    ) -> Result<i64, CoreError> {
        let pack = Connection::open(sqlite_path)?;
        let tx = self.conn.unchecked_transaction()?;
        let mut term_stmt = pack.prepare("SELECT id, headword, domain FROM terms")?;
        let terms = term_stmt.query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
            ))
        })?;
        let mut count = 0;
        for term in terms {
            let (id, headword, domain) = term?;
            let domain = Domain::parse(&domain)?;
            let local_id = format!("{pack_id}/{id}");
            self.insert_term_in_pack(&local_id, &headword, domain, pack_id)?;
            count += 1;
        }
        drop(term_stmt);
        let mut tr_stmt =
            pack.prepare("SELECT term_id, target_lang, meaning, definition FROM term_translations")?;
        let translations = tr_stmt.query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
                row.get::<_, String>(3)?,
            ))
        })?;
        for row in translations {
            let (term_id, lang, meaning, definition) = row?;
            self.insert_translation(
                &format!("{pack_id}/{term_id}"),
                TargetLanguage::parse(&lang)?,
                &meaning,
                &definition,
            )?;
        }
        drop(tr_stmt);
        drop(pack);
        self.insert_pack(pack_id, name, author, count)?;
        self.rebuild_fts()?;
        tx.commit()?;
        Ok(count)
    }

    fn upsert_contribution(&self, record: &ContributionRecord) -> Result<(), CoreError> {
        let payload = serde_json::to_string(record)?;
        self.conn.execute(
            "INSERT OR REPLACE INTO contributions (id, type, status, word, target_lang, domain, payload)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                record.id,
                record.kind_str(),
                record.status_str(),
                record.word,
                record.target_lang.as_str(),
                record.domain.as_str(),
                payload
            ],
        )?;
        Ok(())
    }

    fn load_contribution(&self, id: &str) -> Result<Option<ContributionRecord>, CoreError> {
        let payload: Option<String> = self
            .conn
            .query_row(
                "SELECT payload FROM contributions WHERE id = ?1",
                params![id],
                |row| row.get(0),
            )
            .optional()?;
        match payload {
            Some(json) => Ok(Some(serde_json::from_str(&json)?)),
            None => Ok(None),
        }
    }

    fn term_count(&self) -> Result<i64, CoreError> {
        Ok(self
            .conn
            .query_row("SELECT COUNT(*) FROM terms", [], |row| row.get(0))?)
    }

    fn list_terms(
        &self,
        target_lang: TargetLanguage,
        domain: DomainScope,
    ) -> Result<Vec<SearchHit>, CoreError> {
        let mut stmt = self.conn.prepare(
            "SELECT t.id, t.headword, t.source_lang, t.domain, tr.meaning, tr.definition
             FROM terms t
             JOIN term_translations tr ON tr.term_id = t.id
             JOIN packs p ON p.id = t.pack_id AND p.enabled = 1
             WHERE tr.target_lang = ?1
               AND (?2 = 'all' OR t.domain = ?2)
             ORDER BY t.headword
             LIMIT 50",
        )?;
        let rows = stmt.query_map(params![target_lang.as_str(), domain.as_str()], |row| {
            map_hit(row, target_lang, 0.0)
        })?;
        collect_hits(rows)
    }

    fn search_fts(&self, query: &SearchQuery) -> Result<Vec<SearchHit>, CoreError> {
        let Some(fts) = build_fts_query(&query.text) else {
            return self.list_terms(query.target_lang, query.domain);
        };
        let mut stmt = self.conn.prepare(
            "SELECT t.id, t.headword, t.source_lang, t.domain, tr.meaning, tr.definition, bm25(terms_fts) AS rank
             FROM terms_fts
             JOIN terms t ON t.id = terms_fts.term_id
             JOIN term_translations tr ON tr.term_id = t.id AND tr.target_lang = terms_fts.target_lang
             JOIN packs p ON p.id = t.pack_id AND p.enabled = 1
             WHERE terms_fts MATCH ?1
               AND terms_fts.target_lang = ?2
               AND (?3 = 'all' OR terms_fts.domain = ?3)
             ORDER BY rank
             LIMIT 50",
        )?;
        let rows = stmt.query_map(
            params![fts, query.target_lang.as_str(), query.domain.as_str()],
            |row| {
                let rank: f64 = row.get(6)?;
                map_hit(row, query.target_lang, rank)
            },
        )?;
        collect_hits(rows)
    }
}

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PackRecord {
    pub id: String,
    pub name: String,
    pub author: String,
    pub enabled: bool,
    pub term_count: i64,
}

impl ContributionRecord {
    fn kind_str(&self) -> &'static str {
        match self.kind {
            ContributionType::NewTerm => "new_term",
            ContributionType::TranslationEdit => "translation_edit",
        }
    }

    fn status_str(&self) -> &'static str {
        match self.status {
            ContributionStatus::Pending => "pending",
            ContributionStatus::Approved => "approved",
            ContributionStatus::Rejected => "rejected",
        }
    }
}

fn slug_term_id(word: &str, domain: Domain) -> String {
    let slug: String = word
        .chars()
        .map(|ch| {
            if ch.is_ascii_alphanumeric() {
                ch.to_ascii_lowercase()
            } else {
                '-'
            }
        })
        .collect();
    format!("{}-{}", domain.as_str(), slug.trim_matches('-'))
}

fn migrate_pack_id(conn: &Connection) -> Result<(), CoreError> {
    let mut stmt = conn.prepare("PRAGMA table_info(terms)")?;
    let cols = stmt.query_map([], |row| row.get::<_, String>(1))?;
    let mut has_pack = false;
    for col in cols {
        if col? == "pack_id" {
            has_pack = true;
        }
    }
    if !has_pack {
        conn.execute(
            "ALTER TABLE terms ADD COLUMN pack_id TEXT NOT NULL DEFAULT 'core-seed'",
            [],
        )?;
    }
    Ok(())
}

fn collect_hits(
    rows: rusqlite::MappedRows<'_, impl FnMut(&rusqlite::Row<'_>) -> rusqlite::Result<SearchHit>>,
) -> Result<Vec<SearchHit>, CoreError> {
    let mut hits = Vec::new();
    for row in rows {
        hits.push(row?);
    }
    Ok(hits)
}

fn map_hit(
    row: &rusqlite::Row<'_>,
    target_lang: TargetLanguage,
    rank: f64,
) -> rusqlite::Result<SearchHit> {
    let domain = Domain::parse(&row.get::<_, String>(3)?).map_err(|err| {
        rusqlite::Error::FromSqlConversionFailure(3, rusqlite::types::Type::Text, Box::new(err))
    })?;
    Ok(SearchHit {
        term: Term {
            id: row.get(0)?,
            headword: row.get(1)?,
            source_lang: row.get(2)?,
            domain,
        },
        translation: TermTranslation {
            term_id: row.get(0)?,
            target_lang,
            meaning: row.get(4)?,
            definition: row.get(5)?,
        },
        rank,
    })
}

pub fn fold_search_text(input: &str) -> String {
    input
        .chars()
        .map(|ch| match ch {
            'đ' | 'Đ' => 'd',
            other => other,
        })
        .collect()
}

pub fn build_fts_query(raw: &str) -> Option<String> {
    let folded = fold_search_text(raw);
    let tokens: Vec<String> = folded
        .split_whitespace()
        .map(|token| {
            token
                .chars()
                .filter(|ch| ch.is_alphanumeric() || *ch == '-' || *ch == '_')
                .collect::<String>()
        })
        .filter(|token| !token.is_empty())
        .map(|token| format!("\"{token}\"*"))
        .collect();
    if tokens.is_empty() {
        None
    } else {
        Some(tokens.join(" "))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{DomainScope, SearchQuery, TargetLanguage};

    #[test]
    fn seeds_five_domains_and_six_languages() {
        let db = Dictionary::open_in_memory().unwrap();
        let stats = db.stats(0.0).unwrap();
        assert_eq!(stats.term_count, 10);
        assert_eq!(stats.translation_count, 60);
        assert_eq!(stats.pack_count, 1);
    }

    #[test]
    fn search_matches_headword_and_diacriticless_vietnamese() {
        let db = Dictionary::open_in_memory().unwrap();
        let english = db
            .search(&SearchQuery {
                text: "idempotent".into(),
                target_lang: TargetLanguage::Vi,
                domain: DomainScope::All,
            })
            .unwrap()
            .0;
        assert_eq!(english[0].term.headword, "idempotent");

        let ascii = db
            .search(&SearchQuery {
                text: "luy dang".into(),
                target_lang: TargetLanguage::Vi,
                domain: DomainScope::Tech,
            })
            .unwrap()
            .0;
        assert!(ascii.iter().any(|hit| hit.term.id == "tech-idempotent"));
    }

    #[test]
    fn domain_filter_excludes_other_fields() {
        let db = Dictionary::open_in_memory().unwrap();
        let hits = db
            .search(&SearchQuery {
                text: "a".into(),
                target_lang: TargetLanguage::Vi,
                domain: DomainScope::Legal,
            })
            .unwrap()
            .0;
        assert!(hits.iter().all(|hit| hit.term.domain == Domain::Legal));
    }

    #[test]
    fn search_latency_under_five_ms_on_seed() {
        let db = Dictionary::open_in_memory().unwrap();
        let query = SearchQuery {
            text: "torque".into(),
            target_lang: TargetLanguage::De,
            domain: DomainScope::All,
        };
        let _ = db.search(&query).unwrap();
        let (_, elapsed) = db.search(&query).unwrap();
        assert!(elapsed < 5.0, "search took {elapsed} ms");
    }

    #[test]
    fn settings_roundtrip_defaults_to_open_sans() {
        let db = Dictionary::open_in_memory().unwrap();
        let mut settings = db.load_settings().unwrap().unwrap();
        assert_eq!(settings.ui_font, "open-sans");
        settings.default_target_lang = TargetLanguage::Ja;
        settings.theme_preset = "warm-paper".into();
        db.save_settings(&settings).unwrap();
        let loaded = db.load_settings().unwrap().unwrap();
        assert_eq!(loaded.default_target_lang, TargetLanguage::Ja);
        assert_eq!(loaded.theme_preset, "warm-paper");
    }

    #[test]
    fn contribution_classifies_and_merges_into_fts() {
        let db = Dictionary::open_in_memory().unwrap();
        let created = db
            .submit_contribution(crate::ContributionDraft {
                word: "circuit breaker".into(),
                ipa: None,
                target_lang: TargetLanguage::Vi,
                domain: Domain::Tech,
                proposed_meaning: "Cầu dao ngắt mạch".into(),
                definition: "Cơ cấu tự ngắt khi dòng vượt ngưỡng.".into(),
                example: None,
                standard: Some("Đóng góp cộng đồng".into()),
                author: "tester".into(),
            })
            .unwrap();
        assert_eq!(created.kind, ContributionType::NewTerm);

        let edited = db
            .submit_contribution(crate::ContributionDraft {
                word: "Idempotent".into(),
                ipa: None,
                target_lang: TargetLanguage::Vi,
                domain: Domain::Tech,
                proposed_meaning: "Tính lũy đẳng đã hiệu đính".into(),
                definition: "Định nghĩa cập nhật.".into(),
                example: None,
                standard: None,
                author: "tester".into(),
            })
            .unwrap();
        assert_eq!(edited.kind, ContributionType::TranslationEdit);

        db.review_contribution(&created.id, true, None).unwrap();
        let hits = db
            .search(&SearchQuery {
                text: "circuit breaker".into(),
                target_lang: TargetLanguage::Vi,
                domain: DomainScope::All,
            })
            .unwrap()
            .0;
        assert!(hits.iter().any(|hit| hit.term.headword == "circuit breaker"));
    }

    #[test]
    fn disabling_pack_hides_its_terms() {
        let db = Dictionary::open_in_memory().unwrap();
        db.set_pack_enabled("core-seed", false).unwrap();
        let hits = db
            .search(&SearchQuery {
                text: "idempotent".into(),
                target_lang: TargetLanguage::Vi,
                domain: DomainScope::All,
            })
            .unwrap()
            .0;
        assert!(hits.is_empty());
    }
}
