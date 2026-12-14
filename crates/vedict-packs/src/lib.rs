use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};

use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tar::{Archive, Builder};
use vedict_core::{Domain, TargetLanguage};

pub const PACK_EXTENSION: &str = ".vdict";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PackManifest {
    pub id: String,
    pub name: String,
    pub author: String,
    pub version: String,
    pub domain: Domain,
    pub languages: Vec<TargetLanguage>,
    pub sha256: String,
}

#[derive(Debug, thiserror::Error)]
pub enum PackError {
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
    #[error("json error: {0}")]
    Json(#[from] serde_json::Error),
    #[error("sqlite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("pack is missing {0}")]
    Missing(&'static str),
    #[error("checksum mismatch")]
    ChecksumMismatch,
}

#[derive(Debug, Clone)]
pub struct LoadedPack {
    pub manifest: PackManifest,
    pub sqlite_path: PathBuf,
}

pub fn sha256_hex(bytes: &[u8]) -> String {
    let digest = Sha256::digest(bytes);
    digest.iter().map(|byte| format!("{byte:02x}")).collect()
}

pub fn verify_sha256(expected: &str, actual: &str) -> Result<(), PackError> {
    if expected.eq_ignore_ascii_case(actual) {
        Ok(())
    } else {
        Err(PackError::ChecksumMismatch)
    }
}

pub fn write_vdict(dest: &Path, manifest: &PackManifest, sqlite_bytes: &[u8]) -> Result<(), PackError> {
    let mut manifest = manifest.clone();
    manifest.sha256 = sha256_hex(sqlite_bytes);
    let file = File::create(dest)?;
    let encoder = zstd::stream::write::Encoder::new(file, 3)?;
    let mut tar = Builder::new(encoder);
    append_bytes(&mut tar, "manifest.json", &serde_json::to_vec_pretty(&manifest)?)?;
    append_bytes(&mut tar, "pack.sqlite", sqlite_bytes)?;
    tar.finish()?;
    tar.into_inner()?.finish()?;
    Ok(())
}

pub fn extract_vdict(archive_path: &Path, dest_dir: &Path) -> Result<LoadedPack, PackError> {
    fs::create_dir_all(dest_dir)?;
    let file = File::open(archive_path)?;
    let decoder = zstd::stream::read::Decoder::new(file)?;
    let mut archive = Archive::new(decoder);
    let mut manifest_bytes = None;
    let mut sqlite_bytes = None;
    for entry in archive.entries()? {
        let mut entry = entry?;
        let path = entry.path()?.to_string_lossy().to_string();
        let mut buf = Vec::new();
        entry.read_to_end(&mut buf)?;
        if path.ends_with("manifest.json") {
            manifest_bytes = Some(buf);
        } else if path.ends_with("pack.sqlite") {
            sqlite_bytes = Some(buf);
        }
    }
    let manifest_bytes = manifest_bytes.ok_or(PackError::Missing("manifest.json"))?;
    let sqlite_bytes = sqlite_bytes.ok_or(PackError::Missing("pack.sqlite"))?;
    let manifest: PackManifest = serde_json::from_slice(&manifest_bytes)?;
    verify_sha256(&manifest.sha256, &sha256_hex(&sqlite_bytes))?;
    let sqlite_path = dest_dir.join("pack.sqlite");
    fs::write(dest_dir.join("manifest.json"), manifest_bytes)?;
    fs::write(&sqlite_path, sqlite_bytes)?;
    let _ = Connection::open(&sqlite_path)?;
    Ok(LoadedPack {
        manifest,
        sqlite_path,
    })
}

fn append_bytes<W: std::io::Write>(
    tar: &mut Builder<W>,
    name: &str,
    bytes: &[u8],
) -> Result<(), PackError> {
    let mut header = tar::Header::new_gnu();
    header.set_size(bytes.len() as u64);
    header.set_mode(0o644);
    header.set_cksum();
    tar.append_data(&mut header, name, bytes)?;
    Ok(())
}

pub fn crate_name() -> &'static str {
    "vedict-packs"
}

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite::params;
    use std::time::{SystemTime, UNIX_EPOCH};
    use vedict_core::{Dictionary, DomainScope, SearchQuery, TargetLanguage};

    fn temp_dir() -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "vedict-pack-{}",
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn roundtrip_vdict_and_import_into_fts() {
        let dir = temp_dir();
        let sqlite_path = dir.join("source.sqlite");
        {
            let conn = Connection::open(&sqlite_path).unwrap();
            conn.execute_batch(
                "CREATE TABLE terms (id TEXT PRIMARY KEY, headword TEXT NOT NULL, domain TEXT NOT NULL);
                 CREATE TABLE term_translations (
                   term_id TEXT NOT NULL,
                   target_lang TEXT NOT NULL,
                   meaning TEXT NOT NULL,
                   definition TEXT NOT NULL,
                   PRIMARY KEY (term_id, target_lang)
                 );",
            )
            .unwrap();
            conn.execute(
                "INSERT INTO terms (id, headword, domain) VALUES (?1, ?2, ?3)",
                params!["p1", "cache stampede", "tech"],
            )
            .unwrap();
            conn.execute(
                "INSERT INTO term_translations (term_id, target_lang, meaning, definition)
                 VALUES (?1, ?2, ?3, ?4)",
                params![
                    "p1",
                    "vi",
                    "Dồn cache",
                    "Nhiều yêu cầu cùng lúc làm mới một khóa cache đã hết hạn."
                ],
            )
            .unwrap();
        }
        let sqlite_bytes = fs::read(&sqlite_path).unwrap();
        let archive = dir.join("sample.vdict");
        write_vdict(
            &archive,
            &PackManifest {
                id: "sample-pack".into(),
                name: "Sample Pack".into(),
                author: "tester".into(),
                version: "1.0.0".into(),
                domain: Domain::Tech,
                languages: vec![TargetLanguage::Vi],
                sha256: String::new(),
            },
            &sqlite_bytes,
        )
        .unwrap();

        let loaded = extract_vdict(&archive, &dir.join("unpacked")).unwrap();
        assert_eq!(loaded.manifest.id, "sample-pack");

        let db = Dictionary::open_in_memory().unwrap();
        db.import_pack_sqlite(
            &loaded.manifest.id,
            &loaded.manifest.name,
            &loaded.manifest.author,
            &loaded.sqlite_path,
        )
        .unwrap();
        let hits = db
            .search(&SearchQuery {
                text: "cache stampede".into(),
                target_lang: TargetLanguage::Vi,
                domain: DomainScope::All,
            })
            .unwrap()
            .0;
        assert!(hits.iter().any(|hit| hit.term.headword == "cache stampede"));

        db.set_pack_enabled("sample-pack", false).unwrap();
        let hidden = db
            .search(&SearchQuery {
                text: "cache stampede".into(),
                target_lang: TargetLanguage::Vi,
                domain: DomainScope::All,
            })
            .unwrap()
            .0;
        assert!(hidden.is_empty());
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn rejects_checksum_mismatch() {
        assert!(verify_sha256("aa", "bb").is_err());
    }
}
