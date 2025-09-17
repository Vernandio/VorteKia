use sea_orm::{ActiveValue::Set, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, ColumnTrait, ActiveModelTrait};
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use crate::AppState;
use entity::notification::{self, ActiveModel as NotificationActiveModel, Entity as Notification};

#[derive(Deserialize)]
pub struct CreateNotificationRequest {
    user_id: String,
    text: String,
}

#[tauri::command]
pub async fn create_notification(
    state: State<'_, AppState>,
    payload: CreateNotificationRequest,
) -> Result<ApiResponse<notification::Model>, String> {

    let last_notification = Notification::find()
        .order_by_desc(notification::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_notification {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("NT{:03}", last_id_num + 1)
        }
        None => "NT001".to_string(),
    };

    let new_notification = NotificationActiveModel {
        id: Set(new_id.clone()),
        user_id: Set(payload.user_id),
        text: Set(payload.text),
        ..Default::default() 
    };

    match new_notification.insert(&state.db).await {
        Ok(notification) => Ok(ApiResponse::success(notification)),
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create notification: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct GetNotificationsRequest {
    user_id: String,
}

#[tauri::command]
pub async fn get_all_notifications(
    state: State<'_, AppState>,
    payload: GetNotificationsRequest,
) -> Result<ApiResponse<Vec<notification::Model>>, String> {
    match Notification::find()
        .filter(notification::Column::UserId.eq(payload.user_id))
        .order_by_desc(notification::Column::Id) 
        .all(&state.db)
        .await
    {
        Ok(notifications) if !notifications.is_empty() => Ok(ApiResponse::success(notifications)),
        Ok(_) => Ok(ApiResponse::error("No notifications found.".to_string())),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error: {}",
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