use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Souvenir::Table)
                    .if_not_exists()
                    .col(ColumnDef::new(Souvenir::Id).string().not_null().primary_key())
                    .col(ColumnDef::new(Souvenir::StoreId).string().not_null())
                    .col(ColumnDef::new(Souvenir::Name).string().not_null())
                    .col(ColumnDef::new(Souvenir::Price).decimal().not_null())
                    .col(ColumnDef::new(Souvenir::ImageUrl).string().not_null())
                    .col(ColumnDef::new(Souvenir::Description).text().not_null())
                    .col(ColumnDef::new(Souvenir::Stock).integer().not_null())
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Souvenir::Table).to_owned())
            .await?;

        Ok(())
    }
}

#[derive(DeriveIden)]
enum Souvenir {
    Table,
    Id,
    StoreId,
    Name,
    Price,
    ImageUrl,
    Description,
    Stock,
}
