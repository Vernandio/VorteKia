use anyhow::Result;
use sea_orm::{ActiveValue::Set, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, ActiveModelTrait};
use serde::{Deserialize, Serialize};
use tauri::State;
use entity::chat::{self, ActiveModel as ChatActiveModel, Entity as Chat};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateChatRequest {
    chat_type: String,
    customer_id: Option<String>,
}

#[tauri::command]
pub async fn create_chat(
    state: State<'_, AppState>,
    payload: CreateChatRequest,
) -> Result<ApiResponse<chat::Model>, String> {
    println!("Creating chat of type: {}", payload.chat_type);

    let last_chat = Chat::find()
        .order_by_desc(chat::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_chat {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("CH{:03}", last_id_num + 1)
        }
        None => "CH001".to_string(),
    };

    let new_chat = ChatActiveModel {
        id: Set(new_id.clone()),
        r#type: Set(payload.chat_type),
        user_id: Set(payload.customer_id.clone()), // Allow NULL customer_id
    };

    println!("Creating chat with ID: {}", new_id.clone());

    match new_chat.insert(&state.db).await {
        Ok(chat) => Ok(ApiResponse::success(chat)),
        Err(err) => Ok(ApiResponse::error(format!("Failed to create chat: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetAllChatsRequest {
    chat_type: String,
}

#[tauri::command]
pub async fn get_all_chats(
    state: State<'_, AppState>,
    payload: GetAllChatsRequest,
) -> Result<ApiResponse<Vec<chat::Model>>, String> {
    println!("Fetching all chats of type: {}", payload.chat_type);

    match Chat::find()
        .filter(chat::Column::Type.eq(payload.chat_type.clone()))
        .order_by_asc(chat::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(chats) if !chats.is_empty() => Ok(ApiResponse::success(chats)),
        Ok(_) => Ok(ApiResponse::error(format!("No chats found for type: {}", payload.chat_type))),
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetChatByCustomerRequest {
    customer_id: String,
}

#[tauri::command]
pub async fn get_chat_by_customer(
    state: State<'_, AppState>,
    payload: GetChatByCustomerRequest,
) -> Result<ApiResponse<Option<chat::Model>>, String> {
    // println!("Fetching chat for customer ID: {}", payload.customer_id);

    match Chat::find()
        .filter(chat::Column::UserId.eq(payload.customer_id.clone()))
        .one(&state.db)
        .await
    {
        Ok(Some(chat)) => Ok(ApiResponse::success(Some(chat))),
        Ok(None) => Ok(ApiResponse::error(format!(
            "No chat found for customer ID: {}",
            payload.customer_id
        ))),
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
