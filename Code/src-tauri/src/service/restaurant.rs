use anyhow::Result;
use deadpool_redis::Pool as RedisPool;
use sea_orm::ActiveValue::Set;
use sea_orm::{ActiveModelTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, ColumnTrait};
use serde::{Deserialize, Serialize};
use tauri::{command, image, State};
use chrono::NaiveTime;

use entity::restaurant::{self, ActiveModel as RestaurantActiveModel, Entity as Restaurant};

use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateRestaurantRequest {
    name: String,
    image_url: String,
    opening_time: String,
    closing_time: String,
    cuisine_type: String,
    status: String,
    chef_id: String,
    waiter_id: String,
}

#[tauri::command]
pub async fn create_restaurant(
    state: State<'_, AppState>,
    payload: CreateRestaurantRequest,
) -> Result<ApiResponse<restaurant::Model>, String> {
    println!("Creating restaurant: {}", payload.name);

    let last_restaurant = Restaurant::find()
        .order_by_desc(restaurant::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_restaurant {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("RS{:03}", last_id_num + 1)
        }
        None => "RS001".to_string(),
    };

    let opening_time = NaiveTime::parse_from_str(&payload.opening_time, "%H:%M:%S")
        .map_err(|_| "Invalid opening time format. Use HH:MM:SS".to_string())?;
    let closing_time = NaiveTime::parse_from_str(&payload.closing_time, "%H:%M:%S")
        .map_err(|_| "Invalid closing time format. Use HH:MM:SS".to_string())?;

    let new_restaurant = RestaurantActiveModel {
        id: Set(new_id.clone()),
        name: Set(payload.name),
        image_url: Set(payload.image_url),
        opening_time: Set(opening_time),
        closing_time: Set(closing_time),
        cuisine_type: Set(payload.cuisine_type),
        status: Set(payload.status),
        chef_id: Set(payload.chef_id),
        waiter_id: Set(payload.waiter_id),
    };

    println!("Creating restaurant {}", new_id.clone());

    match new_restaurant.insert(&state.db).await {
        Ok(restaurant) => {
            // cache_delete(&state.redis_pool, "restaurants").await; // Clear cache after insertion
            Ok(ApiResponse::success(restaurant))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create restaurant: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn get_all_restaurants(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<restaurant::Model>>, String> {
    let cache_key = "restaurants";

    // if let Some(cached_data) = cache_get::<Vec<restaurant::Model>>(&state.redis_pool, cache_key).await {
    //     println!("Cache hit: Returning restaurants from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Restaurant::find()
        .order_by_asc(restaurant::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(restaurants) => {
            // cache_set(&state.redis_pool, cache_key, &restaurants, 60).await;
            Ok(ApiResponse::success(restaurants))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetRestaurantRequest {
    id: String,
}

#[tauri::command]
pub async fn get_restaurant_by_id(
    state: State<'_, AppState>,
    payload: GetRestaurantRequest,
) -> Result<ApiResponse<restaurant::Model>, String> {
    let cache_key = format!("restaurant_{}", payload.id);

    // if let Some(cached_data) = cache_get::<restaurant::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning restaurant from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Restaurant::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(restaurant)) => {
            // cache_set(&state.redis_pool, &cache_key, &restaurant, 60).await;
            Ok(ApiResponse::success(restaurant))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No restaurant found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching restaurant: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateRestaurantRequest {
    id: String,
    name: Option<String>,
    image_url: Option<String>,
    opening_time: Option<String>,
    closing_time: Option<String>,
    cuisine_type: Option<String>,
    status: Option<String>,
    chef_id: Option<String>,
    waiter_id: Option<String>,
}

#[tauri::command]
pub async fn update_restaurant(
    state: State<'_, AppState>,
    payload: UpdateRestaurantRequest,
) -> Result<ApiResponse<restaurant::Model>, String> {
    match Restaurant::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_restaurant)) => {
            let mut active_restaurant: RestaurantActiveModel = existing_restaurant.into();

            if let Some(name) = payload.name {
                active_restaurant.name = Set(name);
            }
            if let Some(image_url) = payload.image_url {
                active_restaurant.image_url = Set(image_url);
            }
            if let Some(opening_time) = payload.opening_time {
                let parsed_time = NaiveTime::parse_from_str(&opening_time, "%H:%M:%S")
                    .map_err(|_| "Invalid opening time format. Use HH:MM:SS".to_string())?;
                active_restaurant.opening_time = Set(parsed_time);
            }
            if let Some(closing_time) = payload.closing_time {
                let parsed_time = NaiveTime::parse_from_str(&closing_time, "%H:%M:%S")
                    .map_err(|_| "Invalid closing time format. Use HH:MM:SS".to_string())?;
                active_restaurant.closing_time = Set(parsed_time);
            }
            if let Some(cuisine_type) = payload.cuisine_type {
                active_restaurant.cuisine_type = Set(cuisine_type);
            } 
            if let Some(status) = payload.status {
                active_restaurant.status = Set(status);
            }
            if let Some(chef_id) = payload.chef_id {
                active_restaurant.chef_id = Set(chef_id);
            } 
            if let Some(waiter_id) = payload.waiter_id {
                active_restaurant.waiter_id = Set(waiter_id);
            }

            match active_restaurant.update(&state.db).await {
                Ok(updated_restaurant) => {
                    // cache_delete(&state.redis_pool, "restaurants").await;
                    // cache_delete(&state.redis_pool, &format!("restaurant_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_restaurant))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update restaurant: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No restaurant found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating restaurant: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateRestaurantStatusRequest {
    id: String,
    status: String,
}

#[tauri::command]
pub async fn update_restaurant_status(
    state: State<'_, AppState>,
    payload: UpdateRestaurantStatusRequest,
) -> Result<ApiResponse<restaurant::Model>, String> {
    match Restaurant::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_restaurant)) => {
            let mut active_restaurant: RestaurantActiveModel = existing_restaurant.into();
            active_restaurant.status = Set(payload.status);

            match active_restaurant.update(&state.db).await {
                Ok(updated_restaurant) => {
                    // cache_delete(&state.redis_pool, "restaurants").await;
                    // cache_delete(&state.redis_pool, &format!("restaurant_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_restaurant))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update restaurant status: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No restaurant found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating restaurant status: {}",
            err
        ))),
    }
}


#[tauri::command]
pub async fn delete_restaurant_by_id(
    state: State<'_, AppState>,
    payload: GetRestaurantRequest,
) -> Result<ApiResponse<String>, String> {
    match Restaurant::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(_)) => {
            Restaurant::delete_by_id(payload.id.clone()).exec(&state.db).await.map_err(|err| {
                format!("Failed to delete restaurant: {}", err)
            })?;

            // cache_delete(&state.redis_pool, "restaurants").await;
            // cache_delete(&state.redis_pool, &format!("restaurant_{}", payload.id)).await;

            Ok(ApiResponse::success(format!("Restaurant with ID {} deleted", payload.id)))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No restaurant found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while deleting restaurant: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct GetRestaurantByStaffRequest {
    staff_id: String,
}

#[tauri::command]
pub async fn get_restaurant_by_chefid(
    state: State<'_, AppState>,
    payload: GetRestaurantByStaffRequest,
) -> Result<ApiResponse<Vec<restaurant::Model>>, String> {
    match Restaurant::find()
        .filter(restaurant::Column::ChefId.eq(payload.staff_id.clone()))
        .all(&state.db)
        .await
    {
        Ok(restaurants) if !restaurants.is_empty() => Ok(ApiResponse::success(restaurants)),
        Ok(_) => Ok(ApiResponse::error(format!(
            "No restaurants found for Chef ID: {}",
            payload.staff_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching restaurant: {}",
            err
        ))),
    }
}


#[tauri::command]
pub async fn get_restaurant_by_waiterid(
    state: State<'_, AppState>,
    payload: GetRestaurantByStaffRequest,
) -> Result<ApiResponse<Vec<restaurant::Model>>, String> {
    match Restaurant::find()
        .filter(restaurant::Column::WaiterId.eq(payload.staff_id.clone()))
        .all(&state.db)
        .await
    {
        Ok(restaurants) if !restaurants.is_empty() => Ok(ApiResponse::success(restaurants)),
        Ok(_) => Ok(ApiResponse::error(format!(
            "No restaurants found for Waiter ID: {}",
            payload.staff_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching restaurant: {}",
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