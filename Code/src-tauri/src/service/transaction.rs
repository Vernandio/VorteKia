use anyhow::Result;
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
};
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use chrono::{NaiveDateTime, Utc, Duration};
use rust_decimal::Decimal;
use rust_decimal::prelude::{FromPrimitive, ToPrimitive};

use entity::transaction::{self, ActiveModel as TransactionActiveModel, Entity as Transaction};

use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateTransactionRequest {
    customer_id: String,
    transaction_type: String, // "Ride", "Restaurant", "Store"
    place_id: String,         // RideId, RestaurantId, or StoreId
    item_id: Option<String>,  // Nullable for Ride
    quantity: Option<i32>,    // Defaults to 1 for Ride
    revenue: f64,             // Revenue = Quantity * Price
    status: String,           // "Pending", "Completed", "Cancelled"
}

#[tauri::command]
pub async fn create_transaction(
    state: State<'_, AppState>,
    payload: CreateTransactionRequest,
) -> Result<ApiResponse<transaction::Model>, String> {
    println!("Creating transaction for customer: {}", payload.customer_id);

    let last_transaction = Transaction::find()
        .order_by_desc(transaction::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_transaction {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("TR{:03}", last_id_num + 1)
        }
        None => "TR001".to_string(),
    };

    let new_transaction = TransactionActiveModel {
        id: Set(new_id.clone()),
        time: Set((Utc::now()+Duration::hours(7)).naive_utc()),
        customer_id: Set(payload.customer_id),
        r#type: Set(payload.transaction_type),
        place_id: Set(payload.place_id),
        item_id: Set(payload.item_id),
        quantity: Set(payload.quantity.unwrap_or(1)),
        revenue: Set(Decimal::from_f64_retain(payload.revenue).unwrap()),
        status: Set(payload.status),
    };

    match new_transaction.insert(&state.db).await {
        Ok(transaction) => {
            // cache_delete(&state.redis_pool, "transactions").await;
            Ok(ApiResponse::success(transaction))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create transaction: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn get_all_transactions(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<transaction::Model>>, String> {
    let cache_key = "transactions";

    // if let Some(cached_data) = cache_get::<Vec<transaction::Model>>(&state.redis_pool, cache_key).await {
    //     println!("Cache hit: Returning transactions from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Transaction::find().order_by_asc(transaction::Column::Id).all(&state.db).await {
        Ok(transactions) => {
            // cache_set(&state.redis_pool, cache_key, &transactions, 60).await;
            Ok(ApiResponse::success(transactions))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetTransactionByTypeRequest {
    transaction_type: String,
}

#[tauri::command]
pub async fn get_transaction_by_type(
    state: State<'_, AppState>,
    payload: GetTransactionByTypeRequest,
) -> Result<ApiResponse<Vec<transaction::Model>>, String> {
    let cache_key = format!("transactions_by_type_{}", payload.transaction_type);

    // if let Some(cached_data) = cache_get::<Vec<transaction::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning transactions from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Transaction::find()
        .filter(transaction::Column::Type.eq(payload.transaction_type))
        .order_by_asc(transaction::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(transactions) => {
            // cache_set(&state.redis_pool, &cache_key, &transactions, 60).await;
            Ok(ApiResponse::success(transactions))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching transactions by type: {}",
            err
        ))),
    }
}


#[derive(Deserialize)]
pub struct GetTransactionByCustomer {
    customer_id: String,
}

#[tauri::command]
pub async fn get_transaction_by_customer(
    state: State<'_, AppState>,
    payload: GetTransactionByCustomer,
) -> Result<ApiResponse<Vec<transaction::Model>>, String> {
    let cache_key = format!("transactions_by_customer_{}", payload.customer_id);

    // if let Some(cached_data) = cache_get::<Vec<transaction::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning transactions from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Transaction::find()
        .filter(transaction::Column::CustomerId.eq(payload.customer_id))
        .order_by_asc(transaction::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(transactions) => {
            // cache_set(&state.redis_pool, &cache_key, &transactions, 60).await;
            Ok(ApiResponse::success(transactions))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching transactions by type: {}",
            err
        ))),
    }
}


#[derive(Deserialize)]
pub struct GetTransactionByPlace {
    place_id: String,
}

#[tauri::command]
pub async fn get_transaction_by_place(
    state: State<'_, AppState>,
    payload: GetTransactionByPlace,
) -> Result<ApiResponse<Vec<transaction::Model>>, String> {
    let cache_key = format!("transactions_by_place_{}", payload.place_id);

    // if let Some(cached_data) = cache_get::<Vec<transaction::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning transactions from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Transaction::find()
        .filter(transaction::Column::PlaceId.eq(payload.place_id))
        .order_by_asc(transaction::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(transactions) => {
            // cache_set(&state.redis_pool, &cache_key, &transactions, 60).await;
            Ok(ApiResponse::success(transactions))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching transactions by type: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateTransactionStatusRequest {
    transaction_id: String,
    status: Option<String>,
}

#[tauri::command]
pub async fn update_transaction_status(
    state: State<'_, AppState>,
    payload: UpdateTransactionStatusRequest,
) -> Result<ApiResponse<transaction::Model>, String> {
    println!("Updating transaction status for transaction ID: {}", payload.transaction_id);

    match Transaction::find_by_id(payload.transaction_id.clone()).one(&state.db).await {
        Ok(Some(mut existing_transaction)) => {
            let mut active_transaction: TransactionActiveModel = existing_transaction.into();

            if let Some(status) = payload.status {
                active_transaction.status = Set(status);
            }

            match active_transaction.update(&state.db).await {
                Ok(updated_transaction) => {
                    // cache_delete(&state.redis_pool, "transactions").await;
                    Ok(ApiResponse::success(updated_transaction))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update transaction status: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No transaction found with ID: {}",
            payload.transaction_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating transaction status: {}",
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
