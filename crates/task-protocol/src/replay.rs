use std::collections::HashMap;
use uuid::Uuid;

/// Replay protection. The agent persists this in its local spool so a
/// restart does not reopen the replay window (Sprint 2: sled/SQLite backend).
pub trait ReplayGuard {
    /// Returns `true` if `(task_id, nonce)` was unseen and is now recorded
    /// until `valid_until` (unix seconds). Expired entries are pruned.
    fn check_and_record(&mut self, task_id: Uuid, nonce: [u8; 16], valid_until: i64, now: i64) -> bool;
}

#[derive(Debug, Default)]
pub struct InMemoryReplayGuard {
    seen: HashMap<(Uuid, [u8; 16]), i64>,
    seen_task_ids: HashMap<Uuid, i64>,
}

impl ReplayGuard for InMemoryReplayGuard {
    fn check_and_record(&mut self, task_id: Uuid, nonce: [u8; 16], valid_until: i64, now: i64) -> bool {
        self.seen.retain(|_, until| *until >= now);
        self.seen_task_ids.retain(|_, until| *until >= now);
        // A task id may only ever be executed once, regardless of nonce.
        if self.seen_task_ids.contains_key(&task_id) || self.seen.contains_key(&(task_id, nonce)) {
            return false;
        }
        self.seen.insert((task_id, nonce), valid_until);
        self.seen_task_ids.insert(task_id, valid_until);
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn same_task_id_with_new_nonce_is_still_replay() {
        let mut g = InMemoryReplayGuard::default();
        let id = Uuid::new_v4();
        assert!(g.check_and_record(id, [1; 16], 100, 0));
        assert!(!g.check_and_record(id, [2; 16], 100, 1));
    }

    #[test]
    fn entries_are_pruned_after_expiry() {
        let mut g = InMemoryReplayGuard::default();
        let id = Uuid::new_v4();
        assert!(g.check_and_record(id, [1; 16], 10, 0));
        // After expiry the verifier rejects the task as Expired anyway.
        assert!(g.check_and_record(id, [1; 16], 30, 20));
    }
}
