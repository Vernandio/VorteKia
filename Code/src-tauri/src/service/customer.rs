use anyhow::Result;
use deadpool_redis::{Pool as RedisPool};
use sea_orm::ActiveValue::Set;
use sea_orm::{ActiveModelTrait, DatabaseConnection, EntityTrait, QueryOrder};
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use rust_decimal::Decimal;
use rust_decimal::prelude::{FromPrimitive, ToPrimitive};

use entity::user::{self, ActiveModel as CustomerActiveModel, Entity as Customer};

use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateCustomerRequest {
    name: String,
    balance: i32,
}

#[tauri::command]
pub async fn create_customer(
    state: State<'_, AppState>,
    payload: CreateCustomerRequest,
) -> Result<ApiResponse<user::Model>, String> {
    println!("Creating customer: {}", payload.name);
    
    let last_customer = Customer::find()
        .order_by_desc(user::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_customer {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("US{:03}", last_id_num + 1)
        }
        None => "US001".to_string(),
    };

    let new_customer = CustomerActiveModel {
        id: Set(new_id.clone()),
        name: Set(payload.name),
        balance:  Set(Decimal::from_i128(payload.balance as i128).unwrap()),
    };

    println!("Creating {}", new_id.clone());

    match new_customer.insert(&state.db).await {
        Ok(customer) => {
            // cache_delete(&state.redis_pool, "customer").await;
            Ok(ApiResponse::success(customer))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create customer: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateBalanceRequest {
    id: String,
    balance: i32,
}

#[tauri::command]
pub async fn update_balance(
    state: State<'_, AppState>,
    payload: UpdateBalanceRequest,
) -> Result<ApiResponse<user::Model>, String> {
    match Customer::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_customer)) => {
            let mut active_customer: CustomerActiveModel = existing_customer.into();
            active_customer.balance = Set(Decimal::from_i128(payload.balance as i128).unwrap());

            match active_customer.update(&state.db).await {
                Ok(updated_customer) => {
                    // cache_delete(&state.redis_pool, "customer").await;
                    Ok(ApiResponse::success(updated_customer))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update balance: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No customer found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating balance: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct GetCustomerRequest {
    id: String,
}

#[tauri::command]
pub async fn get_customer_by_id(
    state: State<'_, AppState>,
    payload: GetCustomerRequest,
) -> Result<ApiResponse<user::Model>, String> {
    let cache_key = "customer";

    // if let Some(cached_customer) = cache_get::<user::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning customer from Redis");
    //     return Ok(ApiResponse::success(cached_customer));
    // }

    match Customer::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(customer)) => {
            // cache_set(&state.redis_pool, &cache_key, &customer, 60).await;
            Ok(ApiResponse::success(customer))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No customer found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching customer: {}",
            err
        ))),
    }
}


#[tauri::command]
pub async fn get_all_customers(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<user::Model>>, String> {
    let cache_key = "customer";

    // if let Some(cached_posts) = cache_get::<Vec<user::Model>>(&state.redis_pool, cache_key).await {
    //     println!("Cache hit: Returning posts from Redis");
    //     return Ok(ApiResponse::success(cached_posts));
    // }

    println!("Cache miss: Querying database");
    match Customer::find()
        .order_by_asc(user::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(posts) => {
            // cache_set(&state.redis_pool, cache_key, &posts, 60).await;
            Ok(ApiResponse::success(posts))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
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
