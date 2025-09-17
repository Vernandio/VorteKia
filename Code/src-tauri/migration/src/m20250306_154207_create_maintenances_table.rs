use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Maintenance::Table)
                    .if_not_exists()
                    .col(ColumnDef::new(Maintenance::Id).string().not_null().primary_key())
                    .col(ColumnDef::new(Maintenance::RideId).string().not_null())
                    .col(ColumnDef::new(Maintenance::StaffId).string().not_null())
                    .col(ColumnDef::new(Maintenance::Problem).string().not_null())
                    .col(ColumnDef::new(Maintenance::Status).string().not_null())
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Maintenance::Table).to_owned())
            .await?;

        Ok(())
    }
}

#[derive(DeriveIden)]
enum Maintenance {
    Table,
    Id,
    RideId,
    StaffId,
    Problem,
    Status,
}
