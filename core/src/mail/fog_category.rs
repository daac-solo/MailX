use serde::{Deserialize, Serialize};
use ts_rs::TS;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum FogCategory {
    People,
    Reading,
    Notifications,
}

pub const HINT_LIST_HEADER: u32 = 1;
pub const HINT_PRECEDENCE_BULK: u32 = 2;
pub const HINT_AUTO_SUBMITTED: u32 = 4;

pub fn classify(
    from_address: &str,
    hints: u32,
    sent_to: &dyn Fn(&str) -> bool,
    override_category: Option<FogCategory>,
) -> FogCategory {
    if let Some(cat) = override_category {
        return cat;
    }
    if hints & HINT_AUTO_SUBMITTED != 0 {
        return FogCategory::Notifications;
    }
    if hints & HINT_LIST_HEADER != 0 || hints & HINT_PRECEDENCE_BULK != 0 {
        return FogCategory::Reading;
    }
    if is_automated_address(from_address) {
        return FogCategory::Notifications;
    }
    if sent_to(from_address) {
        return FogCategory::People;
    }
    FogCategory::People
}

fn is_automated_address(address: &str) -> bool {
    let lower = address.trim().to_ascii_lowercase();
    let at = match lower.rfind('@') {
        Some(pos) if pos > 0 => pos,
        _ => return false,
    };
    let raw_local = &lower[..at];
    let local_no_plus = raw_local.split('+').next().unwrap_or(raw_local);
    let local: String = local_no_plus
        .chars()
        .filter(|c| c.is_ascii_alphabetic())
        .collect();
    let domain = &lower[at + 1..];

    const CONTAINS: &[&str] = &[
        "noreply",
        "donotreply",
        "notreply",
        "notification",
        "newsletter",
        "digest",
        "alert",
        "marketing",
        "promo",
        "mailer",
        "bounce",
        "automated",
        "jobalert",
        "subscription",
        "mailerdaemon",
    ];
    const STARTS_WITH: &[&str] = &[
        "account",
        "admin",
        "auto",
        "billing",
        "calendar",
        "campaign",
        "care",
        "community",
        "contact",
        "deals",
        "email",
        "events",
        "feedback",
        "hello",
        "help",
        "info",
        "invoice",
        "mail",
        "member",
        "offers",
        "order",
        "postmaster",
        "receipt",
        "reminder",
        "rewards",
        "sales",
        "security",
        "service",
        "shop",
        "store",
        "support",
        "system",
        "team",
        "update",
        "welcome",
    ];
    const BULK_SUBDOMAINS: &[&str] = &[
        "bounce",
        "comms",
        "crm",
        "e",
        "edm",
        "em",
        "email",
        "emails",
        "info",
        "mail",
        "mailer",
        "mailing",
        "message",
        "messages",
        "marketing",
        "mkt",
        "msg",
        "news",
        "newsletter",
        "notify",
        "notifications",
        "reply",
        "send",
    ];
    const BULK_DOMAINS: &[&str] = &[
        "amazonses.com",
        "docusign.net",
        "greenhouse-mail.io",
        "mailchimp.com",
        "mailgun.org",
        "mandrillapp.com",
        "mcsv.net",
        "postmarkapp.com",
        "sendgrid.net",
    ];

    if CONTAINS.iter().any(|w| local.contains(w)) {
        return true;
    }
    if STARTS_WITH.iter().any(|w| local.starts_with(w)) {
        return true;
    }
    if BULK_DOMAINS
        .iter()
        .any(|d| domain == *d || domain.ends_with(&format!(".{d}")))
    {
        return true;
    }
    let labels: Vec<&str> = domain.split('.').collect();
    if labels.len() > 2 {
        labels[..labels.len() - 2]
            .iter()
            .any(|label| BULK_SUBDOMAINS.contains(label))
    } else {
        false
    }
}

pub fn extract_hints(headers: &[u8]) -> u32 {
    let parser = mail_parser::MessageParser::default();
    let parsed = match parser.parse_headers(headers) {
        Some(msg) => msg,
        None => return 0,
    };
    let mut hints: u32 = 0;
    for header in parsed.headers() {
        let name = header.name().to_ascii_lowercase();
        match name.as_str() {
            "list-unsubscribe" | "list-id" => hints |= HINT_LIST_HEADER,
            "precedence" => {
                if let Some(value) = header.value().as_text() {
                    let lower = value.trim().to_ascii_lowercase();
                    if lower == "bulk" || lower == "list" {
                        hints |= HINT_PRECEDENCE_BULK;
                    }
                }
            }
            "auto-submitted" => {
                if let Some(value) = header.value().as_text() {
                    let lower = value.trim().to_ascii_lowercase();
                    if lower != "no" {
                        hints |= HINT_AUTO_SUBMITTED;
                    }
                }
            }
            _ => {}
        }
    }
    hints
}

#[cfg(test)]
mod tests {
    use super::*;

    fn no_sent_to(_: &str) -> bool {
        false
    }

    #[test]
    fn list_unsubscribe_means_reading() {
        assert_eq!(
            classify(
                "newsletter@example.com",
                HINT_LIST_HEADER,
                &no_sent_to,
                None
            ),
            FogCategory::Reading
        );
    }

    #[test]
    fn precedence_bulk_means_reading() {
        assert_eq!(
            classify("promo@store.com", HINT_PRECEDENCE_BULK, &no_sent_to, None),
            FogCategory::Reading
        );
    }

    #[test]
    fn auto_submitted_means_notifications() {
        assert_eq!(
            classify("cron@server.com", HINT_AUTO_SUBMITTED, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn noreply_address_means_notifications() {
        assert_eq!(
            classify("noreply@github.com", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn no_reply_with_separators_means_notifications() {
        assert_eq!(
            classify("no-reply@service.com", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn mailer_daemon_means_notifications() {
        assert_eq!(
            classify("mailer-daemon@mail.example.com", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn notifications_at_means_notifications() {
        assert_eq!(
            classify("notifications@github.com", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn personal_address_means_people() {
        assert_eq!(
            classify("alice@example.com", 0, &no_sent_to, None),
            FogCategory::People
        );
    }

    #[test]
    fn sent_to_does_not_override_automated_address() {
        let sent_to = |addr: &str| addr == "support@company.com";
        assert_eq!(
            classify("support@company.com", 0, &sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn sent_to_promotes_non_automated_address() {
        let sent_to = |addr: &str| addr == "alice@example.com";
        assert_eq!(
            classify("alice@example.com", 0, &sent_to, None),
            FogCategory::People
        );
    }

    #[test]
    fn manual_override_wins() {
        assert_eq!(
            classify(
                "alice@example.com",
                0,
                &no_sent_to,
                Some(FogCategory::Reading)
            ),
            FogCategory::Reading
        );
    }

    #[test]
    fn bulk_sending_domain_means_notifications() {
        assert_eq!(
            classify("bounces@sendgrid.net", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn bulk_subdomain_means_notifications() {
        assert_eq!(
            classify("hello@email.brand.com", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn notification_at_github_is_notifications() {
        assert_eq!(
            classify("notifications@github.com", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn notification_at_is_notifications() {
        assert_eq!(
            classify("notification@service.com", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn donotreply_is_notifications() {
        assert_eq!(
            classify("donotreply@example.com", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn postmaster_is_notifications() {
        assert_eq!(
            classify("postmaster@mail.example.com", 0, &no_sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn automated_sender_not_promoted_by_sent_to() {
        let sent_to = |addr: &str| addr == "notifications@github.com";
        assert_eq!(
            classify("notifications@github.com", 0, &sent_to, None),
            FogCategory::Notifications
        );
    }

    #[test]
    fn extract_list_unsubscribe_hint() {
        let raw = b"From: news@example.com\r\nList-Unsubscribe: <mailto:unsub@example.com>\r\n\r\n";
        assert_eq!(extract_hints(raw) & HINT_LIST_HEADER, HINT_LIST_HEADER);
    }

    #[test]
    fn extract_precedence_bulk() {
        let raw = b"From: x@y.com\r\nPrecedence: bulk\r\n\r\n";
        assert_eq!(
            extract_hints(raw) & HINT_PRECEDENCE_BULK,
            HINT_PRECEDENCE_BULK
        );
    }

    #[test]
    fn extract_auto_submitted() {
        let raw = b"From: cron@server.com\r\nAuto-Submitted: auto-generated\r\n\r\n";
        assert_eq!(
            extract_hints(raw) & HINT_AUTO_SUBMITTED,
            HINT_AUTO_SUBMITTED
        );
    }

    #[test]
    fn auto_submitted_no_is_not_a_hint() {
        let raw = b"From: alice@example.com\r\nAuto-Submitted: no\r\n\r\n";
        assert_eq!(extract_hints(raw) & HINT_AUTO_SUBMITTED, 0);
    }
}
