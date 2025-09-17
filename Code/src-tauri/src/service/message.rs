use anyhow::Result;
use chrono::{NaiveDateTime, Utc, Duration};
use sea_orm::{ActiveModelTrait, ActiveValue::Set, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder};
use serde::{Deserialize, Serialize};
use tauri::State;
use deadpool_redis::Pool as RedisPool;
use entity::message::{self, ActiveModel as MessageActiveModel, Entity as Message};
use crate::AppState;
use crate::handler::redis::{cache_set, cache_get, cache_delete};

#[derive(Deserialize)]
pub struct CreateMessageRequest {
    chat_id: String,
    sender_id: String,
    text: String,
}

#[tauri::command]
pub async fn create_message(
    state: State<'_, AppState>,
    payload: CreateMessageRequest,
) -> Result<ApiResponse<message::Model>, String> {
    let last_message = Message::find()
        .order_by_desc(message::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_message {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("MS{:03}", last_id_num + 1)
        }
        None => "MS001".to_string(),
    };

    let new_message = MessageActiveModel {
        id: Set(new_id.clone()),
        chat_id: Set(payload.chat_id.clone()),
        sender_id: Set(payload.sender_id.clone()),
        text: Set(payload.text),
        sent_at: Set((Utc::now()+Duration::hours(7)).naive_utc()),
    };

    let inserted_message = new_message.insert(&state.db).await.map_err(|err| format!("Failed to create message: {}", err))?;

    // let cache_key = format!("messages_{}", payload.chat_id);
    // let _ = cache_delete(&state.redis_pool, &cache_key).await;
    // let _ = cache_set(&state.redis_pool, &cache_key, &vec![inserted_message.clone()], 60).await;

    Ok(ApiResponse::success(inserted_message))
}

#[derive(Deserialize)]
pub struct GetNewMessagesRequest {
    chat_id: String,
    last_check: Option<String>,
}

#[tauri::command]
pub async fn get_new_messages(
    state: State<'_, AppState>,
    payload: GetNewMessagesRequest,
) -> Result<ApiResponse<Vec<message::Model>>, String> {
    // let cache_key = format!("messages_{}", payload.chat_id);

    // if let Some(cached_messages) = cache_get::<Vec<message::Model>>(&state.redis_pool, &cache_key).await {
    //     return Ok(ApiResponse::success(cached_messages));
    // }

    let last_check_time = match payload.last_check {
        Some(ref timestamp) => NaiveDateTime::parse_from_str(timestamp, "%Y-%m-%d %H:%M:%S")
            .unwrap_or((Utc::now()+Duration::hours(7)).naive_utc()),
        None => NaiveDateTime::from_timestamp(0, 0),
    };

    let messages = Message::find()
        .filter(message::Column::ChatId.eq(payload.chat_id.clone()))
        .filter(message::Column::SentAt.gt(last_check_time))
        .order_by_asc(message::Column::SentAt)
        .all(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    if !messages.is_empty() {
        // let _ = cache_delete(&state.redis_pool, &cache_key).await;
        // let _ = cache_set(&state.redis_pool, &cache_key, &messages, 60).await;
        return Ok(ApiResponse::success(messages));
    }

    Ok(ApiResponse::error("No new messages.".to_string()))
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
