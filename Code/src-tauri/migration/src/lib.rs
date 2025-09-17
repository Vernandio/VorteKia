pub use sea_orm_migration::prelude::*;

mod m20220101_000001_create_table;
mod m20250302_140507_create_user_table;
mod m20250303_143651_create_restaurants_table;
mod m20250304_055249_create_stores_table;
mod m20250304_062332_create_rides_table;
mod m20250304_071727_create_staffs_table;
mod m20250305_024053_create_proposals_table;
mod m20250305_131554_create_menus_table;
mod m20250305_142205_create_souvenirs_table;
mod m20250305_150950_create_lostandfounds_table;
mod m20250306_123212_create_queues_table;
mod m20250306_154207_create_maintenances_table;
mod m20250317_005954_create_chats_table;
mod m20250317_010230_create_messages_table;
mod m20250320_033017_create_notifications_table;
mod m20250320_033107_create_broadcasts_table;
mod m20250322_041215_create_transactions_table;
mod m20250401_065026_update;
mod m20250401_065738_update_ride;
mod m20250401_065801_update_store;
mod m20250402_065550_update_maintenance;

pub struct Migrator;

#[async_trait::async_trait]
impl MigratorTrait for Migrator {
    fn migrations() -> Vec<Box<dyn MigrationTrait>> {
        vec![
            Box::new(m20220101_000001_create_table::Migration),
            Box::new(m20250302_140507_create_user_table::Migration),
            Box::new(m20250303_143651_create_restaurants_table::Migration),
            Box::new(m20250304_055249_create_stores_table::Migration),
            Box::new(m20250304_062332_create_rides_table::Migration),
            Box::new(m20250304_071727_create_staffs_table::Migration),
            Box::new(m20250305_024053_create_proposals_table::Migration),
            Box::new(m20250305_131554_create_menus_table::Migration),
            Box::new(m20250305_142205_create_souvenirs_table::Migration),
            Box::new(m20250305_150950_create_lostandfounds_table::Migration),
            Box::new(m20250306_123212_create_queues_table::Migration),
            Box::new(m20250306_154207_create_maintenances_table::Migration),
            Box::new(m20250317_005954_create_chats_table::Migration),
            Box::new(m20250317_010230_create_messages_table::Migration),
            Box::new(m20250320_033017_create_notifications_table::Migration),
            Box::new(m20250320_033107_create_broadcasts_table::Migration),
            Box::new(m20250322_041215_create_transactions_table::Migration),
            Box::new(m20250401_065026_update::Migration),
            Box::new(m20250401_065738_update_ride::Migration),
            Box::new(m20250401_065801_update_store::Migration),
            Box::new(m20250402_065550_update_maintenance::Migration),
        ]
    }
}
