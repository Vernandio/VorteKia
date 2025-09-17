use anyhow::Result;
use deadpool_redis::Pool as RedisPool;
use sea_orm::ActiveValue::Set;
use sea_orm::{ActiveModelTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, ColumnTrait};
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use chrono::NaiveTime;
use rust_decimal::Decimal;
use rust_decimal::prelude::{FromPrimitive, ToPrimitive};

use entity::ride::{self, ActiveModel as RideActiveModel, Entity as Ride};
use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateRideRequest {
    name: String,
    image_url: String,
    capacity: i32,
    price: f64,
    status: String,
    staff_id: String, 
    opening_time: String,
    closing_time: String,
}

#[tauri::command]
pub async fn create_ride(
    state: State<'_, AppState>,
    payload: CreateRideRequest,
) -> Result<ApiResponse<ride::Model>, String> {
    println!("Creating ride: {}", payload.name);

    let last_ride = Ride::find()
        .order_by_desc(ride::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_ride {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("RD{:03}", last_id_num + 1)
        }
        None => "RD001".to_string(),
    };

    let opening_time = Some(NaiveTime::parse_from_str(&payload.opening_time, "%H:%M:%S")
        .map_err(|_| "Invalid opening time format. Use HH:MM:SS".to_string())?);
    let closing_time = Some(NaiveTime::parse_from_str(&payload.closing_time, "%H:%M:%S")
        .map_err(|_| "Invalid closing time format. Use HH:MM:SS".to_string())?);

    let new_ride = RideActiveModel {
        id: Set(new_id.clone()),
        name: Set(payload.name),
        image_url: Set(payload.image_url),
        opening_time: Set(opening_time),
        closing_time: Set(closing_time),
        capacity: Set(payload.capacity),
        price: Set(Decimal::from_f64_retain(payload.price).unwrap()),
        status: Set(payload.status),
        staff_id: Set(payload.staff_id), 
    };

    println!("Creating ride {}", new_id.clone());

    match new_ride.insert(&state.db).await {
        Ok(ride) => {
            // cache_delete(&state.redis_pool, "rides").await; // Clear cache after insertion
            Ok(ApiResponse::success(ride))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create ride: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn get_all_rides(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<ride::Model>>, String> {
    let cache_key = "rides";

    // if let Some(cached_data) = cache_get::<Vec<ride::Model>>(&state.redis_pool, cache_key).await {
    //     println!("Cache hit: Returning rides from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Ride::find()
        .order_by_asc(ride::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(rides) => {
            // cache_set(&state.redis_pool, cache_key, &rides, 60).await;
            Ok(ApiResponse::success(rides))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetRideRequest {
    id: String,
}

#[tauri::command]
pub async fn get_ride_by_id(
    state: State<'_, AppState>,
    payload: GetRideRequest,
) -> Result<ApiResponse<ride::Model>, String> {
    let cache_key = format!("ride_{}", payload.id);

    // if let Some(cached_data) = cache_get::<ride::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning ride from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Ride::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(ride)) => {
            // cache_set(&state.redis_pool, &cache_key, &ride, 60).await;
            Ok(ApiResponse::success(ride))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No ride found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching ride: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateRideRequest {
    id: String,
    name: Option<String>,
    image_url: Option<String>,
    capacity: Option<i32>,
    price: Option<f64>,
    status: Option<String>,
    staff_id: Option<String>,
    opening_time: Option<String>,
    closing_time: Option<String>,
}

#[tauri::command]
pub async fn update_ride(
    state: State<'_, AppState>,
    payload: UpdateRideRequest,
) -> Result<ApiResponse<ride::Model>, String> {
    match Ride::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_ride)) => {
            let mut active_ride: RideActiveModel = existing_ride.into();

            if let Some(name) = payload.name {
                active_ride.name = Set(name);
            }
            if let Some(image_url) = payload.image_url {
                active_ride.image_url = Set(image_url);
            }
            if let Some(opening_time) = payload.opening_time {
                let parsed_time = Some(NaiveTime::parse_from_str(&opening_time, "%H:%M:%S")
                    .map_err(|_| "Invalid opening time format. Use HH:MM:SS".to_string())?);
                active_ride.opening_time = Set(parsed_time);
            }
            if let Some(closing_time) = payload.closing_time {
                let parsed_time = Some(NaiveTime::parse_from_str(&closing_time, "%H:%M:%S")
                    .map_err(|_| "Invalid closing time format. Use HH:MM:SS".to_string())?);
                active_ride.closing_time = Set(parsed_time);
            }
            if let Some(capacity) = payload.capacity {
                active_ride.capacity = Set(capacity);
            }
            if let Some(price) = payload.price {
                active_ride.price = Set(Decimal::from_f64_retain(price).unwrap());
            }
            if let Some(status) = payload.status {
                active_ride.status = Set(status);
            }
            if let Some(staff_id) = payload.staff_id {
                active_ride.staff_id = Set(staff_id); // Update staff_id if provided
            }

            match active_ride.update(&state.db).await {
                Ok(updated_ride) => {
                    // cache_delete(&state.redis_pool, "rides").await;
                    // cache_delete(&state.redis_pool, &format!("ride_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_ride))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update ride: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No ride found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating ride: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateRideStatusRequest {
    id: String,
    status: String,
}

#[tauri::command]
pub async fn update_ride_status(
    state: State<'_, AppState>,
    payload: UpdateRideStatusRequest,
) -> Result<ApiResponse<ride::Model>, String> {
    match Ride::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_ride)) => {
            let mut active_ride: RideActiveModel = existing_ride.into();
            active_ride.status = Set(payload.status);

            match active_ride.update(&state.db).await {
                Ok(updated_ride) => {
                    // cache_delete(&state.redis_pool, "rides").await;
                    // cache_delete(&state.redis_pool, &format!("ride_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_ride))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update ride status: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No ride found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating ride status: {}",
            err
        ))),
    }
}


#[tauri::command]
pub async fn delete_ride_by_id(
    state: State<'_, AppState>,
    payload: GetRideRequest,
) -> Result<ApiResponse<String>, String> {
    match Ride::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(_)) => {
            Ride::delete_by_id(payload.id.clone()).exec(&state.db).await.map_err(|err| {
                format!("Failed to delete ride: {}", err)
            })?;

            // cache_delete(&state.redis_pool, "rides").await;
            // cache_delete(&state.redis_pool, &format!("ride_{}", payload.id)).await;

            Ok(ApiResponse::success(format!("Ride with ID {} deleted", payload.id)))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No ride found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while deleting ride: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct GetRideByStaffRequest {
    staff_id: String,
}

#[tauri::command]
pub async fn get_ride_by_staffid(
    state: State<'_, AppState>,
    payload: GetRideByStaffRequest,
) -> Result<ApiResponse<Vec<ride::Model>>, String> {
    let cache_key = format!("rides_by_staff_{}", payload.staff_id);

    // if let Some(cached_data) = cache_get::<Vec<ride::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning rides by Staff ID from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Ride::find()
        .filter(ride::Column::StaffId.eq(payload.staff_id.clone()))
        .all(&state.db)
        .await
    {
        Ok(rides) if !rides.is_empty() => {
            // cache_set(&state.redis_pool, &cache_key, &rides, 60).await;
            Ok(ApiResponse::success(rides))
        }
        Ok(_) => Ok(ApiResponse::error(format!(
            "No rides found for Staff ID: {}",
            payload.staff_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching ride: {}",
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
