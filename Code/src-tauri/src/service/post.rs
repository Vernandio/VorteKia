use anyhow::Result;
use deadpool_redis::{Config as RedisConfig, Pool as RedisPool, Runtime};
use dotenv::dotenv;
use entity::post::{self, ActiveModel as PostActiveModel, Entity as Post};
use sea_orm::ActiveValue::Set;
use sea_orm::{ActiveModelTrait, QueryOrder};
use sea_orm::{Database, DatabaseConnection, EntityTrait};
use serde::{Deserialize, Serialize};
use std::env;
use tauri::{command, Manager, State};

use crate::handler::redis::{cache_delete, cache_get, cache_set};

use crate::AppState;

#[tauri::command]
pub async fn get_all_posts(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<post::Model>>, String> {
    let cache_key = "get_all_posts_cache";

    // if let Some(cached_posts) = cache_get::<Vec<post::Model>>(&state.redis_pool, cache_key).await {
    //     println!("Cache hit: Returning posts from Redis");
    //     return Ok(ApiResponse::success(cached_posts));
    // }

    println!("Cache miss: Querying database");
    match Post::find()
        .order_by_asc(post::Column::Id)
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

#[derive(Deserialize)]
pub struct DeletePostRequest {
    id: i32,
}

#[tauri::command]
pub async fn delete_post(
    state: State<'_, AppState>,
    payload: DeletePostRequest,
) -> Result<ApiResponse<()>, String> {
    match Post::delete_by_id(payload.id).exec(&state.db).await {
        Ok(delete_result) => {
            if delete_result.rows_affected == 0 {
                return Ok(ApiResponse::error(format!(
                    "No post found with ID: {}",
                    payload.id
                )));
            }

            // cache_delete(&state.redis_pool, "get_all_posts_cache").await;
            Ok(ApiResponse::success(()))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to delete post: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct CreatePostRequest {
    title: String,
    text: String,
}

#[tauri::command]
pub async fn create_post(
    state: State<'_, AppState>,
    payload: CreatePostRequest,
) -> Result<ApiResponse<post::Model>, String> {
    let new_post = PostActiveModel {
        title: Set(payload.title),
        text: Set(payload.text),
        ..Default::default()
    };

    match new_post.insert(&state.db).await {
        Ok(post) => {
            // cache_delete(&state.redis_pool, "get_all_posts_cache").await;
            Ok(ApiResponse::success(post))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create post: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdatePostRequest {
    id: i32,
    title: String,
    text: String,
}

#[tauri::command]
pub async fn update_post(
    state: State<'_, AppState>,
    payload: UpdatePostRequest,
) -> Result<ApiResponse<post::Model>, String> {
    match Post::find_by_id(payload.id).one(&state.db).await {
        Ok(Some(existing_post)) => {
            let mut active_post: PostActiveModel = existing_post.into();
            active_post.title = Set(payload.title);
            active_post.text = Set(payload.text);

            match active_post.update(&state.db).await {
                Ok(updated_post) => {
                    // cache_delete(&state.redis_pool, "get_all_posts_cache").await;
                    Ok(ApiResponse::success(updated_post))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update post: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No post found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating post: {}",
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