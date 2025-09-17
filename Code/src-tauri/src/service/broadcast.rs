use sea_orm::{ActiveModelTrait, ActiveValue::Set, DatabaseConnection, EntityTrait, QueryOrder};
use serde::{Deserialize, Serialize};
use tauri::State;
use crate::AppState;
use entity::broadcast::{self, ActiveModel as BroadcastActiveModel, Entity as Broadcast};

#[derive(Deserialize)]
pub struct CreateBroadcastRequest {
    pub receiver_ids: Vec<String>,  
    pub text: String,           
}

#[tauri::command]
pub async fn create_broadcast(
    state: State<'_, AppState>,
    payload: CreateBroadcastRequest,
) -> Result<ApiResponse<broadcast::Model>, String> {
    println!("Creating broadcast: {}", payload.text);

    let last_broadcast = Broadcast::find()
        .order_by_desc(broadcast::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_broadcast {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("BC{:03}", last_id_num + 1)
        }
        None => "BC001".to_string(),
    };

    let new_broadcast = BroadcastActiveModel {
        id: Set(new_id.clone()),
        receiver_id: Set(serde_json::to_value(payload.receiver_ids).unwrap()),  // Store receiver IDs as JSON
        text: Set(payload.text),
    };

    match new_broadcast.insert(&state.db).await {
        Ok(broadcast) => Ok(ApiResponse::success(broadcast)),
        Err(err) => Ok(ApiResponse::error(format!("Failed to create broadcast: {}", err))),
    }
}

#[tauri::command]
pub async fn get_all_broadcasts(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<broadcast::Model>>, String> {
    match Broadcast::find()
        .order_by_desc(broadcast::Column::Id) 
        .all(&state.db)
        .await
    {
        Ok(broadcasts) => Ok(ApiResponse::success(broadcasts)),
        Err(err) => Ok(ApiResponse::error(format!("Failed to fetch broadcasts: {}", err))),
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
