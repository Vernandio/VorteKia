use anyhow::Result;
use deadpool_redis::Pool as RedisPool;
use sea_orm::ActiveValue::Set;
use sea_orm::{ActiveModelTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, ColumnTrait };
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use rust_decimal::Decimal;
use rust_decimal::prelude::{FromPrimitive, ToPrimitive};

use entity::staff::{self, ActiveModel as StaffActiveModel, Entity as Staff};

use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

use bcrypt::{hash, DEFAULT_COST, verify};

fn hash_password(password: &str) -> Result<String, String> {
    // Udah ada saltnya
    hash(password, DEFAULT_COST).map_err(|err| format!("Failed to hash password: {}", err))
}

#[derive(Deserialize)]
pub struct GetStaffByRoleRequest {
    role: String,
}

#[tauri::command]
pub async fn get_all_staff_by_role(
    state: State<'_, AppState>,
    payload: GetStaffByRoleRequest,
) -> Result<ApiResponse<Vec<staff::Model>>, String> {
    let cache_key = format!("staff_role:{}", payload.role);

    // if let Some(cached_data) = cache_get::<Vec<staff::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning staff from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Staff::find()
        .filter(staff::Column::Role.eq(payload.role.clone()))
        .order_by_asc(staff::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(staff) if !staff.is_empty() => {
            // cache_set(&state.redis_pool, &cache_key, &staff, 60).await;
            Ok(ApiResponse::success(staff))
        }
        Ok(_) => Ok(ApiResponse::error(format!(
            "No staff found with role: {}",
            payload.role
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching staff: {}",
            err
        ))),
    }
}


#[tauri::command]
pub async fn db_check(state: State<'_, AppState>) -> Result<String, String> {
    match state.db.ping().await {
        Ok(_) => Ok("Database connected!".to_string()),
        Err(err) => Err(format!("DB connection failed: {}", err)),
    }
}

#[derive(Deserialize)]
pub struct CreateStaffRequest {
    name: String,
    password: String,
    role: String,
    division: String,
}

#[tauri::command]
pub async fn create_staff(
    state: State<'_, AppState>,
    payload: CreateStaffRequest,
) -> Result<ApiResponse<staff::Model>, String> {
    println!("Creating staff: {}", payload.name);

    let last_staff = Staff::find()
        .order_by_desc(staff::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_staff {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("ST{:03}", last_id_num + 1)
        }
        None => "ST001".to_string(),
    };

    let hashed_password = hash_password(&payload.password)?;

    let new_staff = StaffActiveModel {
        id: Set(new_id.clone()),
        name: Set(payload.name),
        password: Set(hashed_password),
        role: Set(payload.role),
        division: Set(payload.division),
    };

    println!("Creating staff {}", new_id.clone());

    match new_staff.insert(&state.db).await {
        Ok(staff) => {
            // cache_delete(&state.redis_pool, "staff").await;
            Ok(ApiResponse::success(staff))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create staff: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn get_all_staff(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<staff::Model>>, String> {
    let cache_key = "staff";

    // if let Some(cached_data) = cache_get::<Vec<staff::Model>>(&state.redis_pool, cache_key).await {
    //     println!("Cache hit: Returning staff from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Staff::find()
        .order_by_asc(staff::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(staff) => {
            // cache_set(&state.redis_pool, cache_key, &staff, 60).await;
            Ok(ApiResponse::success(staff))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetStaffRequest {
    id: String,
}

#[tauri::command]
pub async fn get_staff_by_id(
    state: State<'_, AppState>,
    payload: GetStaffRequest,
) -> Result<ApiResponse<staff::Model>, String> {
    let cache_key = format!("staff_{}", payload.id);

    // if let Some(cached_data) = cache_get::<staff::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning staff from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Staff::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(staff)) => {
            // cache_set(&state.redis_pool, &cache_key, &staff, 60).await;
            Ok(ApiResponse::success(staff))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No staff found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching staff: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateStaffRequest {
    id: String,
    name: Option<String>,
    password: Option<String>,
    role: Option<String>,
    division: Option<String>,
}

#[tauri::command]
pub async fn update_staff(
    state: State<'_, AppState>,
    payload: UpdateStaffRequest,
) -> Result<ApiResponse<staff::Model>, String> {
    match Staff::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_staff)) => {
            let mut active_staff: StaffActiveModel = existing_staff.into();

            if let Some(name) = payload.name {
                active_staff.name = Set(name);
            }
            if let Some(password) = payload.password {
                active_staff.password = Set(password);
            }
            if let Some(role) = payload.role {
                active_staff.role = Set(role);
            }
            if let Some(division) = payload.division {
                active_staff.division = Set(division);
            }

            match active_staff.update(&state.db).await {
                Ok(updated_staff) => {
                    // cache_delete(&state.redis_pool, "staff").await;
                    // cache_delete(&state.redis_pool, &format!("staff_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_staff))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update staff: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No staff found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating staff: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn delete_staff_by_id(
    state: State<'_, AppState>,
    payload: GetStaffRequest,
) -> Result<ApiResponse<String>, String> {
    match Staff::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(_)) => {
            Staff::delete_by_id(payload.id.clone()).exec(&state.db).await.map_err(|err| {
                format!("Failed to delete staff: {}", err)
            })?;

            // cache_delete(&state.redis_pool, "staff").await;
            // cache_delete(&state.redis_pool, &format!("staff_{}", payload.id)).await;

            Ok(ApiResponse::success(format!("Staff with ID {} deleted", payload.id)))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No staff found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while deleting staff: {}",
            err
        ))),
    }
}


#[derive(Deserialize)]
pub struct GetStaffLoginRequest {
    id: String,
    password: String
}

#[tauri::command]
pub async fn staff_login(
    state: State<'_, AppState>,
    payload: GetStaffLoginRequest,
) -> Result<ApiResponse<staff::Model>, String> {
    let cache_key = format!("staff:{}", payload.id);

    // if let Some(cached_staff) = cache_get::<staff::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning staff from Redis");
    //     return Ok(ApiResponse::success(cached_staff));
    // }

    match Staff::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(staff)) => {
            let is_valid = verify_password(&staff.password, &payload.password)?;
            if is_valid {
                // cache_set(&state.redis_pool, &cache_key, &staff, 60).await;
                Ok(ApiResponse::success(staff))
            } else {
                Ok(ApiResponse::error("Invalid password".to_string()))
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No staff found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching staff: {}",
            err
        ))),
    }
}


fn verify_password(stored_hash: &str, entered_password: &str) -> Result<bool, String> {
    verify(entered_password, stored_hash).map_err(|err| format!("Failed to verify password: {}", err))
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
