use anyhow::Result;
use deadpool_redis::Pool as RedisPool;
use sea_orm::ActiveValue::Set;
use sea_orm::{ColumnTrait, QueryFilter, ActiveModelTrait, DatabaseConnection, EntityTrait, QueryOrder};
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use rust_decimal::Decimal;
use rust_decimal::prelude::{FromPrimitive, ToPrimitive};

use entity::souvenir::{self, ActiveModel as SouvenirActiveModel, Entity as Souvenir};

use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateSouvenirRequest {
    store_id: String,
    name: String,
    price: f64,
    image_url: String,
    description: String,
    stock: i32,
}

#[tauri::command]
pub async fn create_souvenir(
    state: State<'_, AppState>,
    payload: CreateSouvenirRequest,
) -> Result<ApiResponse<souvenir::Model>, String> {
    println!("Creating souvenir: {}", payload.name);

    let last_souvenir = Souvenir::find()
        .order_by_desc(souvenir::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_souvenir {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("SV{:03}", last_id_num + 1)
        }
        None => "SV001".to_string(),
    };

    let new_souvenir = SouvenirActiveModel {
        id: Set(new_id.clone()),
        store_id: Set(payload.store_id),
        name: Set(payload.name),
        price: Set(Decimal::from_f64_retain(payload.price).unwrap()),
        image_url: Set(payload.image_url),
        description: Set(payload.description),
        stock: Set(payload.stock),
    };

    println!("Creating souvenir {}", new_id.clone());

    match new_souvenir.insert(&state.db).await {
        Ok(souvenir) => {
            // cache_delete(&state.redis_pool, &format!("souvenirs_{}", souvenir.store_id)).await;
            Ok(ApiResponse::success(souvenir))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create souvenir: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateSouvenirRequest {
    id: String,
    store_id: Option<String>,
    name: Option<String>,
    price: Option<f64>,
    image_url: Option<String>,
    description: Option<String>,
    stock: Option<i32>,
}

#[tauri::command]
pub async fn update_souvenir(
    state: State<'_, AppState>,
    payload: UpdateSouvenirRequest,
) -> Result<ApiResponse<souvenir::Model>, String> {
    match Souvenir::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_souvenir)) => {
            let mut active_souvenir: SouvenirActiveModel = existing_souvenir.into();

            if let Some(store_id) = payload.store_id {
                active_souvenir.store_id = Set(store_id);
            }
            if let Some(name) = payload.name {
                active_souvenir.name = Set(name);
            }
            if let Some(price) = payload.price {
                active_souvenir.price = Set(Decimal::from_f64_retain(price).unwrap());
            }
            if let Some(image_url) = payload.image_url {
                active_souvenir.image_url = Set(image_url);
            }
            if let Some(description) = payload.description {
                active_souvenir.description = Set(description);
            }
            if let Some(stock) = payload.stock {
                active_souvenir.stock = Set(stock);
            }

            match active_souvenir.update(&state.db).await {
                Ok(updated_souvenir) => {
                    // cache_delete(&state.redis_pool, &format!("souvenirs_{}", updated_souvenir.store_id)).await;
                    // cache_delete(&state.redis_pool, &format!("souvenir_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_souvenir))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update souvenir: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No souvenir found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating souvenir: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct GetSouvenirByStoreRequest {
    store_id: String,
}

#[tauri::command]
pub async fn get_all_souvenirs_by_store(
    state: State<'_, AppState>,
    payload: GetSouvenirByStoreRequest,
) -> Result<ApiResponse<Vec<souvenir::Model>>, String> {
    let cache_key = format!("souvenirs_{}", payload.store_id);

    // if let Some(cached_data) = cache_get::<Vec<souvenir::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning souvenirs from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Souvenir::find()
        .filter(souvenir::Column::StoreId.eq(payload.store_id.clone()))
        .order_by_asc(souvenir::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(souvenirs) => {
            // cache_set(&state.redis_pool, &cache_key, &souvenirs, 60).await;
            Ok(ApiResponse::success(souvenirs))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetSouvenirRequest {
    id: String,
}

#[tauri::command]
pub async fn get_souvenir_by_id(
    state: State<'_, AppState>,
    payload: GetSouvenirRequest,
) -> Result<ApiResponse<souvenir::Model>, String> {
    let cache_key = format!("souvenir_{}", payload.id);

    // if let Some(cached_data) = cache_get::<souvenir::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning souvenir from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Souvenir::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(souvenir)) => {
            // cache_set(&state.redis_pool, &cache_key, &souvenir, 60).await;
            Ok(ApiResponse::success(souvenir))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No souvenir found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching souvenir: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn delete_souvenir_by_id(
    state: State<'_, AppState>,
    payload: GetSouvenirRequest,
) -> Result<ApiResponse<String>, String> {
    match Souvenir::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(souvenir)) => {
            Souvenir::delete_by_id(payload.id.clone()).exec(&state.db).await.map_err(|err| {
                format!("Failed to delete souvenir: {}", err)
            })?;

            // cache_delete(&state.redis_pool, &format!("souvenirs_{}", souvenir.store_id)).await;
            // cache_delete(&state.redis_pool, &format!("souvenir_{}", payload.id)).await;

            Ok(ApiResponse::success(format!("Souvenir with ID {} deleted", payload.id)))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No souvenir found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while deleting souvenir: {}",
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
