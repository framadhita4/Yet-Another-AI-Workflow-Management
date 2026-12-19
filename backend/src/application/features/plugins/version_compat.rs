use semver::{Version, VersionReq};

use crate::application::errors::app_error::AppError;

pub const DEFAULT_BACKEND_VERSION: &str = "0.1.0";

pub fn parse_version(value: &str) -> Result<Version, AppError> {
    Version::parse(value.trim())
        .map_err(|e| AppError::Validation(format!("invalid semver '{value}': {e}")))
}

pub fn satisfies_requirement(
    system_version: &str,
    requirement: Option<&str>,
) -> Result<bool, AppError> {
    let Some(req) = requirement.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(true);
    };

    let sys = parse_version(system_version)?;
    let req = VersionReq::parse(req)
        .map_err(|e| AppError::Validation(format!("invalid version requirement '{req}': {e}")))?;
    Ok(req.matches(&sys))
}

pub fn is_compatible_same_major(installed: &str, target: &str) -> Result<bool, AppError> {
    let a = parse_version(installed)?;
    let b = parse_version(target)?;
    Ok(a.major == b.major)
}

pub fn is_update_available(installed: &str, catalog_current: &str) -> Result<bool, AppError> {
    let installed = parse_version(installed)?;
    let current = parse_version(catalog_current)?;
    Ok(current > installed)
}

pub fn nearest_compatible_version(
    installed: &str,
    candidates: &[String],
) -> Result<Option<String>, AppError> {
    let installed = parse_version(installed)?;
    let mut best: Option<(Version, String)> = None;

    for candidate in candidates {
        let Ok(v) = parse_version(candidate) else {
            continue;
        };
        if v.major != installed.major {
            continue;
        }
        if v < installed {
            continue;
        }
        if best.as_ref().is_none_or(|(b, _)| v < *b) {
            best = Some((v, candidate.clone()));
        }
    }

    Ok(best.map(|(_, s)| s))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn satisfies_wildcard() {
        assert!(satisfies_requirement("0.1.0", Some("*")).unwrap());
    }

    #[test]
    fn same_major_compatible() {
        assert!(is_compatible_same_major("1.0.0", "1.2.0").unwrap());
        assert!(!is_compatible_same_major("1.0.0", "2.0.0").unwrap());
    }

    #[test]
    fn update_available_when_newer() {
        assert!(is_update_available("1.0.0", "1.1.0").unwrap());
        assert!(!is_update_available("1.1.0", "1.0.0").unwrap());
    }
}
