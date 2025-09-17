use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Queue::Table)
                    .if_not_exists()
                    .col(ColumnDef::new(Queue::Id).string().not_null().primary_key())
                    .col(ColumnDef::new(Queue::RideId).string().not_null())
                    .col(ColumnDef::new(Queue::CustomerId).string().not_null())
                    .col(ColumnDef::new(Queue::Status).string().not_null())
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Queue::Table).to_owned())
            .await?;

        Ok(())
    }
}

#[derive(DeriveIden)]
enum Queue {
    Table,
    Id,
    RideId,
    CustomerId,
    Status,
}
