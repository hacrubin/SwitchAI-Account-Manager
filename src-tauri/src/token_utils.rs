use base64::Engine;
use serde_json::Value;

pub fn decode_jwt_payload(token: &str) -> Option<Value> {
    let payload = token.split('.').nth(1)?;
    let mut padded = payload.to_string();
    while padded.len() % 4 != 0 {
        padded.push('=');
    }
    let decoded = base64::engine::general_purpose::URL_SAFE
        .decode(padded.as_bytes())
        .ok()?;
    serde_json::from_slice(&decoded).ok()
}

pub fn extract_account_id(id_token: &str) -> Option<String> {
    let payload = decode_jwt_payload(id_token)?;
    let auth_claim = payload
        .get("https://api.openai.com/auth")
        .and_then(Value::as_object);

    auth_claim
        .and_then(|auth| {
            auth.get("chatgpt_account_id")
                .or_else(|| auth.get("account_id"))
                .and_then(Value::as_str)
                .map(ToOwned::to_owned)
        })
        .or_else(|| {
            payload
                .get("sub")
                .and_then(Value::as_str)
                .map(ToOwned::to_owned)
        })
}

pub fn extract_email(id_token: &str) -> Option<String> {
    decode_jwt_payload(id_token)?
        .get("email")
        .and_then(Value::as_str)
        .map(ToOwned::to_owned)
}

pub fn token_exp(token: &str) -> Option<i64> {
    decode_jwt_payload(token)?
        .get("exp")
        .and_then(Value::as_i64)
}

pub fn normalized_identity_field(value: Option<&str>) -> Option<&str> {
    value.map(str::trim).filter(|value| !value.is_empty())
}

/// Returns whether two Codex/ChatGPT account identities represent the same
/// (workspace, member) session.
///
/// ChatGPT Team workspaces share a single `chatgpt_account_id` across every
/// member, while one email address can belong to multiple workspaces (such as
/// a Personal Plus workspace and a Team workspace). Both fields must agree
/// whenever present on both sides.
pub fn codex_identity_matches(
    left_account_id: Option<&str>,
    left_email: Option<&str>,
    right_account_id: Option<&str>,
    right_email: Option<&str>,
) -> bool {
    let left_id = normalized_identity_field(left_account_id);
    let right_id = normalized_identity_field(right_account_id);
    let left_email = normalized_identity_field(left_email);
    let right_email = normalized_identity_field(right_email);

    if let (Some(left), Some(right)) = (left_id, right_id)
        && left != right
    {
        return false;
    }
    if let (Some(left), Some(right)) = (left_email, right_email)
        && !left.eq_ignore_ascii_case(right)
    {
        return false;
    }

    (left_id.is_some() && right_id.is_some()) || (left_email.is_some() && right_email.is_some())
}

#[cfg(test)]
mod tests {
    use super::codex_identity_matches;

    #[test]
    fn codex_identity_distinguishes_same_team_members_and_multi_workspace_email() {
        assert!(codex_identity_matches(
            Some("team-ws"),
            Some("alice@example.com"),
            Some("team-ws"),
            Some("ALICE@example.com"),
        ));
        assert!(!codex_identity_matches(
            Some("team-ws"),
            Some("alice@example.com"),
            Some("team-ws"),
            Some("bob@example.com"),
        ));
        assert!(!codex_identity_matches(
            Some("plus-ws"),
            Some("alice@example.com"),
            Some("team-ws"),
            Some("alice@example.com"),
        ));
        assert!(codex_identity_matches(
            Some("team-ws"),
            None,
            Some("team-ws"),
            Some("alice@example.com"),
        ));
        assert!(codex_identity_matches(
            None,
            Some("alice@example.com"),
            None,
            Some("ALICE@example.com"),
        ));
        assert!(!codex_identity_matches(None, None, None, None));
    }
}
