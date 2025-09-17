use sea_orm_migration::prelude::*;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .alter_table(
                Table::alter()
                    .table(Store::Table)
                    .add_column(ColumnDef::new(Store::OpeningTime).time().null())
                    .add_column(ColumnDef::new(Store::ClosingTime).time().null())
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .alter_table(
                Table::alter()
                    .table(Store::Table)
                    .drop_column(Store::OpeningTime)
                    .drop_column(Store::ClosingTime)
                    .to_owned(),
            )
            .await
    }
}

#[derive(DeriveIden)]
enum Store {
    Table,
    OpeningTime,
    ClosingTime,
}
