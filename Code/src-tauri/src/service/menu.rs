use anyhow::Result;
use deadpool_redis::Pool as RedisPool;
use sea_orm::ActiveValue::Set;
use sea_orm::{ColumnTrait, QueryFilter, ActiveModelTrait, DatabaseConnection, EntityTrait, QueryOrder};
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use rust_decimal::Decimal;
use rust_decimal::prelude::{FromPrimitive, ToPrimitive};

use entity::menu::{self, ActiveModel as MenuActiveModel, Entity as Menu};

use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateMenuRequest {
    restaurant_id: String,
    image_url: String,
    name: String,
    price: f64,
}

#[tauri::command]
pub async fn create_menu(
    state: State<'_, AppState>,
    payload: CreateMenuRequest,
) -> Result<ApiResponse<menu::Model>, String> {
    println!("Creating menu: {}", payload.name);

    let last_menu = Menu::find()
        .order_by_desc(menu::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_menu {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("MN{:03}", last_id_num + 1)
        }
        None => "MN001".to_string(),
    };

    let new_menu = MenuActiveModel {
        id: Set(new_id.clone()),
        restaurant_id: Set(payload.restaurant_id),
        image_url: Set(payload.image_url),
        name: Set(payload.name),
        price: Set(Decimal::from_f64_retain(payload.price).unwrap()),
    };

    println!("Creating menu {}", new_id.clone());

    match new_menu.insert(&state.db).await {
        Ok(menu) => {
            // cache_delete(&state.redis_pool, &format!("menus_{}", menu.restaurant_id)).await;
            Ok(ApiResponse::success(menu))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create menu: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateMenuRequest {
    id: String,
    restaurant_id: Option<String>,
    image_url: Option<String>,
    name: Option<String>,
    price: Option<f64>,
}

#[tauri::command]
pub async fn update_menu(
    state: State<'_, AppState>,
    payload: UpdateMenuRequest,
) -> Result<ApiResponse<menu::Model>, String> {
    match Menu::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_menu)) => {
            let mut active_menu: MenuActiveModel = existing_menu.into();

            if let Some(restaurant_id) = payload.restaurant_id {
                active_menu.restaurant_id = Set(restaurant_id);
            }
            if let Some(image_url) = payload.image_url {
                active_menu.image_url = Set(image_url);
            }
            if let Some(name) = payload.name {
                active_menu.name = Set(name);
            }
            if let Some(price) = payload.price {
                active_menu.price = Set(Decimal::from_f64_retain(price).unwrap())
            }

            match active_menu.update(&state.db).await {
                Ok(updated_menu) => {
                    // cache_delete(&state.redis_pool, &format!("menus_{}", updated_menu.restaurant_id)).await;
                    // cache_delete(&state.redis_pool, &format!("menu_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_menu))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update menu: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No menu found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating menu: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct GetMenuByRestaurantRequest {
    restaurant_id: String,
}

#[tauri::command]
pub async fn get_all_menu_by_restaurant(
    state: State<'_, AppState>,
    payload: GetMenuByRestaurantRequest,
) -> Result<ApiResponse<Vec<menu::Model>>, String> {
    let cache_key = format!("menus_{}", payload.restaurant_id);

    // if let Some(cached_data) = cache_get::<Vec<menu::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning menus from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Menu::find()
        .filter(menu::Column::RestaurantId.eq(payload.restaurant_id.clone()))
        .order_by_asc(menu::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(menus) => {
            // cache_set(&state.redis_pool, &cache_key, &menus, 60).await;
            Ok(ApiResponse::success(menus))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetMenuRequest {
    id: String,
}

#[tauri::command]
pub async fn get_menu_by_id(
    state: State<'_, AppState>,
    payload: GetMenuRequest,
) -> Result<ApiResponse<menu::Model>, String> {
    let cache_key = format!("menu_{}", payload.id);

    // if let Some(cached_data) = cache_get::<menu::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning menu from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Menu::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(menu)) => {
            // cache_set(&state.redis_pool, &cache_key, &menu, 60).await;
            Ok(ApiResponse::success(menu))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No menu found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching menu: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn delete_menu_by_id(
    state: State<'_, AppState>,
    payload: GetMenuRequest,
) -> Result<ApiResponse<String>, String> {
    match Menu::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(menu)) => {
            Menu::delete_by_id(payload.id.clone()).exec(&state.db).await.map_err(|err| {
                format!("Failed to delete menu: {}", err)
            })?;

            // cache_delete(&state.redis_pool, &format!("menus_{}", menu.restaurant_id)).await;
            // cache_delete(&state.redis_pool, &format!("menu_{}", payload.id)).await;

            Ok(ApiResponse::success(format!("Menu with ID {} deleted", payload.id)))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No menu found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while deleting menu: {}",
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
