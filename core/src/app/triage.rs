//! Mail triage: classify incoming mail on job-application accounts by keyword
//! matching so only high-signal messages (interviews, human follow-ups)
//! produce notifications.

use crate::events::NewMailMessage;
use crate::settings::MailTriageSettings;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, serde::Serialize, serde::Deserialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
pub enum TriageCategory {
    Interview,
    Rejection,
    Confirmation,
    Noise,
    HumanFollowup,
}

impl TriageCategory {
    fn as_str(self) -> &'static str {
        match self {
            Self::Interview => "interview",
            Self::Rejection => "rejection",
            Self::Confirmation => "confirmation",
            Self::Noise => "noise",
            Self::HumanFollowup => "humanFollowup",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TriageResult {
    pub email_id: String,
    pub category: TriageCategory,
}

// Each list is checked against the lowercased subject. Order matters: the
// first match wins, and interview signals are checked before rejections so
// "interview unfortunately rescheduled" classifies as interview.

const INTERVIEW_SIGNALS: &[&str] = &[
    "interview",
    "phone screen",
    "on-site",
    "onsite",
    "technical assessment",
    "take-home",
    "take home",
    "coding challenge",
    "coding test",
    "schedule a call",
    "schedule a chat",
    "meet with the team",
    "next steps in your application",
    "move forward with your",
    "pleased to invite",
    "like to invite you",
    "would like to schedule",
    "availability for",
    "offer letter",
    "offer of employment",
    "we'd like to extend",
];

const REJECTION_SIGNALS: &[&str] = &[
    "after careful consideration",
    "other candidates",
    "not moving forward",
    "not to move forward",
    "decided not to proceed",
    "unable to offer",
    "not selected",
    "regret to inform",
    "we regret",
    "unfortunately",
    "not be moving forward",
    "will not be proceeding",
    "position has been filled",
    "gone with another",
    "went with another",
    "chosen to pursue other",
    "not the right fit",
    "keep your resume on file",
];

const CONFIRMATION_SIGNALS: &[&str] = &[
    "application received",
    "application was received",
    "thank you for applying",
    "thanks for applying",
    "successfully submitted",
    "we received your application",
    "your application has been",
    "application confirmation",
    "confirming your application",
];

const NOISE_SENDERS: &[&str] = &[
    "noreply@",
    "no-reply@",
    "notifications@",
    "mailer-daemon@",
    "digest@",
    "newsletter@",
    "updates@linkedin",
    "jobs-noreply@",
    "jobalerts",
];

/// Classify a message by its subject line and sender address.
pub fn classify(message: &NewMailMessage) -> TriageCategory {
    let subject = message.subject.to_lowercase();
    let address = message.from.address.to_lowercase();

    // Noise senders first — no-reply addresses never carry interview invites.
    if NOISE_SENDERS.iter().any(|s| address.contains(s)) {
        return TriageCategory::Noise;
    }

    // Interview signals beat rejection signals (a rescheduled interview is
    // still an interview).
    if INTERVIEW_SIGNALS.iter().any(|s| subject.contains(s)) {
        return TriageCategory::Interview;
    }
    if REJECTION_SIGNALS.iter().any(|s| subject.contains(s)) {
        return TriageCategory::Rejection;
    }
    if CONFIRMATION_SIGNALS.iter().any(|s| subject.contains(s)) {
        return TriageCategory::Confirmation;
    }

    // Unrecognized subjects from real senders pass through as potential
    // human follow-ups — the safe default for a recruiter's one-line reply.
    TriageCategory::HumanFollowup
}

/// Which arrivals should still notify, given the triage settings.
pub fn filter_for_notification(
    arrivals: &[NewMailMessage],
    settings: &MailTriageSettings,
) -> Vec<NewMailMessage> {
    arrivals
        .iter()
        .filter(|msg| {
            let category = classify(msg);
            settings
                .notify_categories
                .iter()
                .any(|c| c == category.as_str())
        })
        .cloned()
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::MailAddress;

    fn msg(subject: &str, address: &str) -> NewMailMessage {
        NewMailMessage {
            email_id: "1".into(),
            from: MailAddress {
                name: None,
                address: address.into(),
            },
            subject: subject.into(),
            received_at: "2026-11-29T00:00:00Z".into(),
        }
    }

    #[test]
    fn interview_invitation() {
        let m = msg(
            "Interview Invitation - Software Engineer",
            "recruiter@company.com",
        );
        assert_eq!(classify(&m), TriageCategory::Interview);
    }

    #[test]
    fn phone_screen() {
        let m = msg("Phone Screen with Hiring Manager", "hr@startup.io");
        assert_eq!(classify(&m), TriageCategory::Interview);
    }

    #[test]
    fn rejection() {
        let m = msg(
            "Update on your application - After careful consideration",
            "talent@bigcorp.com",
        );
        assert_eq!(classify(&m), TriageCategory::Rejection);
    }

    #[test]
    fn unfortunately_rejection() {
        let m = msg("Re: Software Engineer Role - Unfortunately", "hr@co.com");
        assert_eq!(classify(&m), TriageCategory::Rejection);
    }

    #[test]
    fn confirmation() {
        let m = msg(
            "Thank you for applying to Software Engineer",
            "careers@company.com",
        );
        assert_eq!(classify(&m), TriageCategory::Confirmation);
    }

    #[test]
    fn noreply_is_noise() {
        let m = msg("Your weekly job digest", "noreply@linkedin.com");
        assert_eq!(classify(&m), TriageCategory::Noise);
    }

    #[test]
    fn unknown_subject_from_human_is_followup() {
        let m = msg("Quick question about your resume", "alice@company.com");
        assert_eq!(classify(&m), TriageCategory::HumanFollowup);
    }

    #[test]
    fn interview_beats_unfortunately() {
        let m = msg("Interview unfortunately rescheduled to Friday", "hr@co.com");
        assert_eq!(classify(&m), TriageCategory::Interview);
    }

    #[test]
    fn filter_keeps_interview_and_followup() {
        let arrivals = vec![
            msg("Interview Invitation", "hr@a.com"),
            msg("After careful consideration", "hr@b.com"),
            msg("Quick question", "alice@c.com"),
            msg("Your weekly digest", "noreply@linkedin.com"),
        ];
        let settings = MailTriageSettings::default();
        let kept = filter_for_notification(&arrivals, &settings);
        assert_eq!(kept.len(), 2);
        assert!(kept[0].subject.contains("Interview"));
        assert!(kept[1].subject.contains("Quick question"));
    }
}
