use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Ride::Table)
                    .if_not_exists()
                    .col(ColumnDef::new(Ride::Id).string().not_null().primary_key())
                    .col(ColumnDef::new(Ride::StaffId).string().not_null())
                    .col(string(Ride::Name).not_null())
                    .col(string(Ride::ImageURL).not_null())
                    .col(integer(Ride::Capacity).not_null())
                    .col(decimal(Ride::Price).not_null())
                    .col(string(Ride::Status).not_null())
                    .to_owned(),
            )
            .await?;
        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Ride::Table).to_owned())
            .await
    }
}

#[derive(DeriveIden)]
enum Ride {
    Table,
    Id,
    StaffId,
    Name,
    ImageURL,
    Capacity,
    Price,
    Status,
}
