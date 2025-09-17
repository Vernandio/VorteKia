use anyhow::Result;
use deadpool_redis::Pool as RedisPool;
use sea_orm::ActiveValue::Set;
use sea_orm::{ActiveModelTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, ColumnTrait};
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use chrono::NaiveTime;

use entity::queue::{self, ActiveModel as QueueActiveModel, Entity as Queue};
use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateQueueRequest {
    ride_id: String,
    customer_id: String,
    status: String,
}

#[tauri::command]
pub async fn create_queue(
    state: State<'_, AppState>,
    payload: CreateQueueRequest,
) -> Result<ApiResponse<queue::Model>, String> {
    println!("Creating queue for ride ID: {}", payload.ride_id);
    let cache_key = format!("queue_ride_{}", payload.ride_id);

    let last_queue = Queue::find()
        .order_by_desc(queue::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_queue {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("QU{:03}", last_id_num + 1)
        }
        None => "QU001".to_string(),
    };

    let new_queue = QueueActiveModel {
        id: Set(new_id.clone()),
        ride_id: Set(payload.ride_id),
        customer_id: Set(payload.customer_id),
        status: Set(payload.status),
    };

    println!("Creating queue with ID: {}", new_id.clone());

    match new_queue.insert(&state.db).await {
        Ok(queue) => {
            // cache_delete(&state.redis_pool, "queues").await; // Clear cache after insertion
            // cache_delete(&state.redis_pool, &cache_key).await; // Clear cache after insertion   
            Ok(ApiResponse::success(queue))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create queue: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct GetQueueRequest {
    id: String,
}

#[tauri::command]
pub async fn get_all_queue_by_ride_id(
    state: State<'_, AppState>,
    payload: GetQueueRequest,
) -> Result<ApiResponse<Vec<queue::Model>>, String> {
    let cache_key = format!("queue_ride_{}", payload.id);

    // if let Some(cached_data) = cache_get::<Vec<queue::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning queue from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database for ride ID: {}", payload.id);
    match Queue::find()
        .filter(queue::Column::RideId.eq(payload.id.clone()))
        .all(&state.db)
        .await
    {
        Ok(queues) => {
            // cache_set(&state.redis_pool, &cache_key, &queues, 60).await;
            Ok(ApiResponse::success(queues))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[tauri::command]
pub async fn get_all_queue_by_customer_id(
    state: State<'_, AppState>,
    payload: GetQueueRequest,
) -> Result<ApiResponse<Vec<queue::Model>>, String> {
    let cache_key = format!("queue_customer_{}", payload.id);

    // if let Some(cached_data) = cache_get::<Vec<queue::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning queue from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database for customer ID: {}", payload.id);
    match Queue::find()
        .filter(queue::Column::CustomerId.eq(payload.id.clone()))
        .all(&state.db)
        .await
    {
        Ok(queues) => {
            // cache_set(&state.redis_pool, &cache_key, &queues, 60).await;
            Ok(ApiResponse::success(queues))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct UpdateQueueStatusRequest {
    id: String,
    status: String,
}

#[tauri::command]
pub async fn update_queue_status(
    state: State<'_, AppState>,
    payload: UpdateQueueStatusRequest,
) -> Result<ApiResponse<queue::Model>, String> {
    match Queue::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_queue)) => {
            let mut active_queue: QueueActiveModel = existing_queue.into();
            active_queue.status = Set(payload.status);
            
            let cache_key = format!("queue_ride_{}", active_queue.ride_id.clone().unwrap());

            match active_queue.update(&state.db).await {
                Ok(updated_queue) => {
                    // cache_delete(&state.redis_pool, "queues").await; // Clear cache after update
                    // cache_delete(&state.redis_pool, &cache_key).await; // Clear cache after update
                    Ok(ApiResponse::success(updated_queue))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update queue status: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No queue found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating queue status: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn delete_queue_by_id(
    state: State<'_, AppState>,
    payload: GetQueueRequest,
) -> Result<ApiResponse<()>, String> {
    match Queue::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(queue)) => {
            let cache_key = format!("queue_ride_{}", queue.ride_id.clone());
            match Queue::delete_by_id(payload.id).exec(&state.db).await {
                Ok(_) => {
                    // cache_delete(&state.redis_pool, "queues").await; // Clear cache after delete
                    // cache_delete(&state.redis_pool, &cache_key).await; // Clear cache after update
                    Ok(ApiResponse::success(()))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to delete queue: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!("No queue found with ID: {}", payload.id))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while deleting queue: {}",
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
