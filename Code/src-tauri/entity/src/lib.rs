pub mod post;
pub mod user;
pub mod restaurant;
pub mod prelude;
pub mod store;
pub mod ride;
pub mod staff;
pub mod proposal;
pub mod menu;
pub mod souvenir;
pub mod lost_and_found_item;
pub mod queue;
pub mod maintenance;
pub mod chat;
pub mod message;
pub mod notification;
pub mod broadcast;
pub mod transaction;

pub fn add(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_works() {
        let result = add(2, 2);
        assert_eq!(result, 4);
    }
}
