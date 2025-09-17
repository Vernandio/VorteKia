use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Menu::Table)
                    .if_not_exists()
                    .col(ColumnDef::new(Menu::Id).string().not_null().primary_key())
                    .col(ColumnDef::new(Menu::RestaurantId).string().not_null())
                    .col(ColumnDef::new(Menu::ImageUrl).string().not_null())
                    .col(ColumnDef::new(Menu::Name).string().not_null())
                    .col(ColumnDef::new(Menu::Price).decimal().not_null())
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(Menu::Table).to_owned())
            .await?;

        Ok(())
    }
}

#[derive(DeriveIden)]
enum Menu {
    Table,
    Id,
    RestaurantId,
    ImageUrl,
    Name,
    Price,
}
