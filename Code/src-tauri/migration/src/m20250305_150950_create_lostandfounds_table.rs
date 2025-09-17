use sea_orm_migration::{prelude::*, schema::*};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(LostAndFoundItem::Table)
                    .if_not_exists()
                    .col(ColumnDef::new(LostAndFoundItem::ItemID).string().not_null().primary_key())
                    .col(ColumnDef::new(LostAndFoundItem::ImageUrl).string())
                    .col(ColumnDef::new(LostAndFoundItem::Name).string().not_null())
                    .col(ColumnDef::new(LostAndFoundItem::Type).string().not_null())
                    .col(ColumnDef::new(LostAndFoundItem::Color).string().not_null())
                    .col(ColumnDef::new(LostAndFoundItem::LastSeen).string())
                    .col(ColumnDef::new(LostAndFoundItem::FounderID).string())
                    .col(ColumnDef::new(LostAndFoundItem::OwnerID).string())
                    .col(ColumnDef::new(LostAndFoundItem::Status).string().not_null())
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(LostAndFoundItem::Table).to_owned())
            .await?;

        Ok(())
    }
}

#[derive(DeriveIden)]
enum LostAndFoundItem {
    Table,
    ItemID,
    ImageUrl,
    Name,
    Type,
    Color,
    LastSeen,
    FounderID,
    OwnerID,
    Status,
}
