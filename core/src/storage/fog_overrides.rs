use chrono::{SecondsFormat, Utc};
use rusqlite::params;

use super::Storage;
use crate::mail::fog_category::FogCategory;
use crate::AppError;

impl Storage {
    pub(crate) fn set_sender_fog_category(
        &mut self,
        address: &str,
        category: FogCategory,
    ) -> Result<(), AppError> {
        let cat_str = match category {
            FogCategory::People => "people",
            FogCategory::Reading => "reading",
            FogCategory::Notifications => "notifications",
        };
        self.db.execute(
            "INSERT INTO sender_category_overrides(address, category, updated_at)
             VALUES (?1, ?2, ?3)
             ON CONFLICT(address) DO UPDATE SET category = excluded.category, updated_at = excluded.updated_at",
            params![
                address.to_ascii_lowercase(),
                cat_str,
                Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true),
            ],
        )?;
        Ok(())
    }

    pub(crate) fn remove_sender_fog_category(
        &mut self,
        address: &str,
    ) -> Result<(), AppError> {
        self.db.execute(
            "DELETE FROM sender_category_overrides WHERE address = ?1",
            [address.to_ascii_lowercase()],
        )?;
        Ok(())
    }

    pub(crate) fn sender_fog_category(
        &self,
        address: &str,
    ) -> Result<Option<FogCategory>, AppError> {
        let result: Option<String> = self
            .db
            .query_row(
                "SELECT category FROM sender_category_overrides WHERE address = ?1",
                [address.to_ascii_lowercase()],
                |row| row.get(0),
            )
            .ok();
        Ok(result.and_then(|s| match s.as_str() {
            "people" => Some(FogCategory::People),
            "reading" => Some(FogCategory::Reading),
            "notifications" => Some(FogCategory::Notifications),
            _ => None,
        }))
    }

    pub(crate) fn all_sender_fog_overrides(
        &self,
    ) -> Result<Vec<(String, FogCategory)>, AppError> {
        let mut stmt = self.db.prepare(
            "SELECT address, category FROM sender_category_overrides ORDER BY address",
        )?;
        let rows = stmt
            .query_map([], |row| {
                let address: String = row.get(0)?;
                let cat: String = row.get(1)?;
                Ok((address, cat))
            })?
            .filter_map(|r| r.ok())
            .filter_map(|(addr, cat)| {
                let category = match cat.as_str() {
                    "people" => FogCategory::People,
                    "reading" => FogCategory::Reading,
                    "notifications" => FogCategory::Notifications,
                    _ => return None,
                };
                Some((addr, category))
            })
            .collect();
        Ok(rows)
    }
}
