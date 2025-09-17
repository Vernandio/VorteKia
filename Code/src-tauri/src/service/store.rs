use anyhow::Result;
use deadpool_redis::Pool as RedisPool;
use sea_orm::ActiveValue::Set;
use sea_orm::{ActiveModelTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, ColumnTrait};
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use chrono::NaiveTime;

use entity::store::{self, ActiveModel as StoreActiveModel, Entity as Store};

use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateStoreRequest {
    name: String,
    image_url: String,
    status: String,
    staff_id: String,
    opening_time: String,
    closing_time: String,
}

#[tauri::command]
pub async fn create_store(
    state: State<'_, AppState>,
    payload: CreateStoreRequest,
) -> Result<ApiResponse<store::Model>, String> {
    println!("Creating store: {}", payload.name);

    let last_store = Store::find()
        .order_by_desc(store::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_store {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("SR{:03}", last_id_num + 1)
        }
        None => "SR001".to_string(),
    };

    let opening_time = Some(NaiveTime::parse_from_str(&payload.opening_time, "%H:%M:%S")
        .map_err(|_| "Invalid opening time format. Use HH:MM:SS".to_string())?);
    let closing_time = Some(NaiveTime::parse_from_str(&payload.closing_time, "%H:%M:%S")
        .map_err(|_| "Invalid closing time format. Use HH:MM:SS".to_string())?);

    let new_store = StoreActiveModel {
        id: Set(new_id.clone()),
        name: Set(payload.name),
        image_url: Set(payload.image_url),
        opening_time: Set(opening_time),
        closing_time: Set(closing_time),
        status: Set(payload.status),
        staff_id: Set(payload.staff_id),
    };

    println!("Creating store {}", new_id.clone());

    match new_store.insert(&state.db).await {
        Ok(store) => {
            // cache_delete(&state.redis_pool, "stores").await; // Clear cache after insertion
            Ok(ApiResponse::success(store))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create store: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn get_all_stores(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<store::Model>>, String> {
    let cache_key = "stores";

    // if let Some(cached_data) = cache_get::<Vec<store::Model>>(&state.redis_pool, cache_key).await {
    //     println!("Cache hit: Returning stores from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Store::find()
        .order_by_asc(store::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(stores) => {
            // cache_set(&state.redis_pool, cache_key, &stores, 60).await;
            Ok(ApiResponse::success(stores))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetStoreRequest {
    id: String,
}

#[tauri::command]
pub async fn get_store_by_id(
    state: State<'_, AppState>,
    payload: GetStoreRequest,
) -> Result<ApiResponse<store::Model>, String> {
    let cache_key = format!("store_{}", payload.id);

    // if let Some(cached_data) = cache_get::<store::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning store from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Store::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(store)) => {
            // cache_set(&state.redis_pool, &cache_key, &store, 60).await;
            Ok(ApiResponse::success(store))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No store found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching store: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateStoreRequest {
    id: String,
    name: Option<String>,
    image_url: Option<String>,
    status: Option<String>,
    staff_id: Option<String>,
    opening_time: Option<String>,
    closing_time: Option<String>,
}

#[tauri::command]
pub async fn update_store(
    state: State<'_, AppState>,
    payload: UpdateStoreRequest,
) -> Result<ApiResponse<store::Model>, String> {
    match Store::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_store)) => {
            let mut active_store: StoreActiveModel = existing_store.into();

            if let Some(name) = payload.name {
                active_store.name = Set(name);
            }
            if let Some(image_url) = payload.image_url {
                active_store.image_url = Set(image_url);
            }
            if let Some(opening_time) = payload.opening_time {
                let parsed_time = Some(NaiveTime::parse_from_str(&opening_time, "%H:%M:%S")
                    .map_err(|_| "Invalid opening time format. Use HH:MM:SS".to_string())?);
                active_store.opening_time = Set(parsed_time);
            }
            if let Some(closing_time) = payload.closing_time {
                let parsed_time = Some(NaiveTime::parse_from_str(&closing_time, "%H:%M:%S")
                    .map_err(|_| "Invalid closing time format. Use HH:MM:SS".to_string())?);
                active_store.closing_time = Set(parsed_time);
            }
            if let Some(status) = payload.status {
                active_store.status = Set(status);
            }
            if let Some(staff_id) = payload.staff_id{
                active_store.staff_id = Set(staff_id)
            }

            match active_store.update(&state.db).await {
                Ok(updated_store) => {
                    // cache_delete(&state.redis_pool, "stores").await;
                    // cache_delete(&state.redis_pool, &format!("store_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_store))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update store: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No store found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating store: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateStoreStatusRequest {
    id: String,
    status: String,
}

#[tauri::command]
pub async fn update_store_status(
    state: State<'_, AppState>,
    payload: UpdateStoreStatusRequest,
) -> Result<ApiResponse<store::Model>, String> {
    match Store::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_store)) => {
            let mut active_store: StoreActiveModel = existing_store.into();
            active_store.status = Set(payload.status);

            match active_store.update(&state.db).await {
                Ok(updated_store) => {
                    // cache_delete(&state.redis_pool, "stores").await;
                    // cache_delete(&state.redis_pool, &format!("store_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_store))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update store status: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No store found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating store status: {}",
            err
        ))),
    }
}


#[tauri::command]
pub async fn delete_store_by_id(
    state: State<'_, AppState>,
    payload: GetStoreRequest,
) -> Result<ApiResponse<String>, String> {
    match Store::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(_)) => {
            Store::delete_by_id(payload.id.clone()).exec(&state.db).await.map_err(|err| {
                format!("Failed to delete store: {}", err)
            })?;

            // cache_delete(&state.redis_pool, "stores").await;
            // cache_delete(&state.redis_pool, &format!("store_{}", payload.id)).await;

            Ok(ApiResponse::success(format!("Store with ID {} deleted", payload.id)))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No store found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while deleting store: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct GetStoreByStaffRequest {
    staff_id: String,
}

#[tauri::command]
pub async fn get_store_by_staffid(
    state: State<'_, AppState>,
    payload: GetStoreByStaffRequest,
) -> Result<ApiResponse<Vec<store::Model>>, String> {
    match Store::find()
        .filter(store::Column::StaffId.eq(payload.staff_id.clone()))
        .all(&state.db)
        .await
    {
        Ok(stores) if !stores.is_empty() => Ok(ApiResponse::success(stores)),
        Ok(_) => Ok(ApiResponse::error(format!(
            "No stores found for Staff ID: {}",
            payload.staff_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching store: {}",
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
