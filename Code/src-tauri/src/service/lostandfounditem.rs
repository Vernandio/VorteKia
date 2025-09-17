use anyhow::Result;
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
};
use serde::{Deserialize, Serialize};
use tauri::{command, State};

use entity::lost_and_found_item::{self, ActiveModel as LostAndFoundItemActiveModel, Entity as LostAndFoundItem};

use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateLostAndFoundItemRequest {
    image_url: Option<String>,
    name: String,
    r#type: String,
    color: String,
    last_seen: Option<String>,
    founder_id: Option<String>,
    owner_id: Option<String>,
    status: String,
}

#[tauri::command]
pub async fn create_lost_and_found_item(
    state: State<'_, AppState>,
    payload: CreateLostAndFoundItemRequest,
) -> Result<ApiResponse<lost_and_found_item::Model>, String> {
    println!("Creating lost and found item: {}", payload.name);

    let last_item = LostAndFoundItem::find()
        .order_by_desc(lost_and_found_item::Column::ItemId)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_item {
        Some(last) => {
            let last_id_num: i32 = last.item_id[2..].parse().unwrap_or(0);
            format!("LS{:03}", last_id_num + 1)
        }
        None => "LS001".to_string(),
    };

    let new_item = LostAndFoundItemActiveModel {
        item_id: Set(new_id.clone()),
        image_url: Set(payload.image_url),
        name: Set(payload.name),
        r#type: Set(payload.r#type),
        color: Set(payload.color),
        last_seen: Set(payload.last_seen), 
        founder_id: Set(payload.founder_id), 
        owner_id: Set(payload.owner_id),
        status: Set(payload.status),
    };

    match new_item.insert(&state.db).await {
        Ok(item) => {
            // cache_delete(&state.redis_pool, "lost_and_found_items").await;
            Ok(ApiResponse::success(item))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create lost and found item: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct GetLostAndFoundItemRequest {
    item_id: String,
}

#[tauri::command]
pub async fn get_lost_and_found_item_by_id(
    state: State<'_, AppState>,
    payload: GetLostAndFoundItemRequest,
) -> Result<ApiResponse<lost_and_found_item::Model>, String> {
    let cache_key = format!("lost_and_found_item_{}", payload.item_id);

    // if let Some(cached_data) = cache_get::<lost_and_found_item::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning lost and found item from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match LostAndFoundItem::find_by_id(payload.item_id.clone()).one(&state.db).await {
        Ok(Some(item)) => {
            // cache_set(&state.redis_pool, &cache_key, &item, 60).await;
            Ok(ApiResponse::success(item))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No lost and found item found with ID: {}",
            payload.item_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching lost and found item: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn get_all_lost_and_found_items(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<lost_and_found_item::Model>>, String> {
    let cache_key = "lost_and_found_items";

    // if let Some(cached_data) = cache_get::<Vec<lost_and_found_item::Model>>(&state.redis_pool, cache_key).await {
    //     println!("Cache hit: Returning lost and found items from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match LostAndFoundItem::find()
        .order_by_asc(lost_and_found_item::Column::LastSeen)
        .all(&state.db)
        .await
    {
        Ok(items) => {
            // cache_set(&state.redis_pool, cache_key, &items, 60).await;
            Ok(ApiResponse::success(items))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct UpdateLostAndFoundItemStatusRequest {
    item_id: String,
    status: String,
}

#[tauri::command]
pub async fn update_lost_and_found_item_status(
    state: State<'_, AppState>,
    payload: UpdateLostAndFoundItemStatusRequest,
) -> Result<ApiResponse<lost_and_found_item::Model>, String> {
    match LostAndFoundItem::find_by_id(payload.item_id.clone()).one(&state.db).await {
        Ok(Some(existing_item)) => {
            let mut active_item: LostAndFoundItemActiveModel = existing_item.into();
            active_item.status = Set(payload.status);

            match active_item.update(&state.db).await {
                Ok(updated_item) => {
                    // cache_delete(&state.redis_pool, "lost_and_found_items").await;
                    // cache_delete(&state.redis_pool, &format!("lost_and_found_item_{}", payload.item_id)).await;
                    Ok(ApiResponse::success(updated_item))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update lost and found item status: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No lost and found item found with ID: {}",
            payload.item_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating lost and found item status: {}",
            err
        ))),
    }
}


#[derive(Deserialize)]
pub struct UpdateLostAndFoundItemRequest {
    id: String,
    image_url: Option<String>,
    name: Option<String>,
    r#type: Option<String>,
    color: Option<String>,
    last_seen: Option<String>,
    founder_id: Option<String>,
    owner_id: Option<String>,
}

#[tauri::command]
pub async fn update_lost_and_found_item(
    state: State<'_, AppState>,
    payload: UpdateLostAndFoundItemRequest,
) -> Result<ApiResponse<lost_and_found_item::Model>, String> {
    match LostAndFoundItem::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_item)) => {
            let mut active_item: LostAndFoundItemActiveModel = existing_item.into();

            if let Some(name) = payload.name {
                active_item.name = Set(name);
            }
            if let Some(image_url) = payload.image_url {
                active_item.image_url = Set(Some(image_url));
            }
            if let Some(r#type) = payload.r#type {
                active_item.r#type = Set(r#type);
            }
            if let Some(color) = payload.color {
                active_item.color = Set(color);
            }
            if let Some(last_seen) = payload.last_seen {
                active_item.last_seen = Set(Some(last_seen));
            }
            if let Some(founder_id) = payload.founder_id {
                active_item.founder_id = Set(Some(founder_id));
            }
            if let Some(owner_id) = payload.owner_id {
                active_item.owner_id = Set(Some(owner_id));
            }

            match active_item.update(&state.db).await {
                Ok(updated_item) => {
                    // cache_delete(&state.redis_pool, "rides").await;
                    // cache_delete(&state.redis_pool, &format!("ride_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_item))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update item: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No item found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating item: {}",
            err
        ))),
    }
}

#[derive(Serialize)]
#[serde(tag = "status", rename_all = "lowercase")]
pub enum ApiResponse<T: Serialize> {
    Success { data: T, message: Option<String> },
    Error { data: Option<T>, message: String },
}

impl<T: Serialize> ApiResponse<T> {
    fn success(data: T) -> Self {
        ApiResponse::Success {
            data,
            message: None,
        }
    }

    fn error(message: String) -> Self {
        ApiResponse::Error {
            data: None,
            message,
        }
    }
}
