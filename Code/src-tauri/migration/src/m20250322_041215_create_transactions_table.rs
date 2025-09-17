use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Transaction::Table)
                    .if_not_exists()
                    .col(ColumnDef::new(Transaction::Id).string().not_null().primary_key())
                    .col(ColumnDef::new(Transaction::Time).timestamp().not_null().default(Expr::current_timestamp()))
                    .col(ColumnDef::new(Transaction::CustomerId).string().not_null())
                    .col(ColumnDef::new(Transaction::Type).string().not_null())
                    .col(ColumnDef::new(Transaction::PlaceId).string().not_null())
                    .col(ColumnDef::new(Transaction::ItemId).string())
                    .col(ColumnDef::new(Transaction::Quantity).integer().not_null().default(1))
                    .col(ColumnDef::new(Transaction::Revenue).decimal().not_null())
                    .col(ColumnDef::new(Transaction::Status).string().not_null())
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Transaction::Table).to_owned())
            .await?;

        Ok(())
    }
}

#[derive(DeriveIden)]
enum Transaction {
    Table,
    Id,
    Time,
    CustomerId,
    Type,
    PlaceId,
    ItemId,
    Quantity,
    Revenue,
    Status,
}
