use anyhow::Result;
use deadpool_redis::Pool as RedisPool;
use sea_orm::ActiveValue::Set;
use sea_orm::{ActiveModelTrait, DatabaseConnection, EntityTrait, QueryOrder};
use serde::{Deserialize, Serialize};
use tauri::{command, State};

use entity::proposal::{self, ActiveModel as ProposalActiveModel, Entity as Proposal};

use crate::handler::redis::{cache_delete, cache_get, cache_set};
use crate::AppState;

#[derive(Deserialize)]
pub struct CreateProposalRequest {
    r#type: String,
    status: String,
    reason: Option<String>,
}

#[tauri::command]
pub async fn create_proposal(
    state: State<'_, AppState>,
    payload: CreateProposalRequest,
) -> Result<ApiResponse<proposal::Model>, String> {
    println!("Creating proposal of type: {}", payload.r#type);

    let last_proposal = Proposal::find()
        .order_by_desc(proposal::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_proposal {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("PR{:03}", last_id_num + 1)
        }
        None => "PR001".to_string(), 
    };

    let new_proposal = ProposalActiveModel {
        id: Set(new_id.clone()),
        r#type: Set(payload.r#type),
        status: Set(payload.status),
        reason: Set(payload.reason),
    };

    println!("Creating proposal with ID: {}", new_id);

    match new_proposal.insert(&state.db).await {
        Ok(proposal) => {
            // cache_delete(&state.redis_pool, "proposals").await;
            Ok(ApiResponse::success(proposal))
        }
        Err(err) => Ok(ApiResponse::error(format!("Failed to create proposal: {}", err))),
    }
}

#[tauri::command]
pub async fn get_all_proposals(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<proposal::Model>>, String> {
    let cache_key = "proposals";

    // if let Some(cached_data) = cache_get::<Vec<proposal::Model>>(&state.redis_pool, cache_key).await {
    //     println!("Cache hit: Returning proposals from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    println!("Cache miss: Querying database");
    match Proposal::find()
        .order_by_asc(proposal::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(proposals) => {
            // cache_set(&state.redis_pool, cache_key, &proposals, 60).await;
            Ok(ApiResponse::success(proposals))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetProposalRequest {
    id: String,
}

#[tauri::command]
pub async fn get_proposal_by_id(
    state: State<'_, AppState>,
    payload: GetProposalRequest,
) -> Result<ApiResponse<proposal::Model>, String> {
    let cache_key = format!("proposal_{}", payload.id);

    // if let Some(cached_data) = cache_get::<proposal::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning proposal from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Proposal::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(proposal)) => {
            // cache_set(&state.redis_pool, &cache_key, &proposal, 60).await;
            Ok(ApiResponse::success(proposal))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No proposal found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching proposal: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateProposalRequest {
    id: String,
    r#type: Option<String>,
    status: Option<String>,
    reason: Option<String>,
}

#[tauri::command]
pub async fn update_proposal(
    state: State<'_, AppState>,
    payload: UpdateProposalRequest,
) -> Result<ApiResponse<proposal::Model>, String> {
    match Proposal::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(existing_proposal)) => {
            let mut active_proposal: ProposalActiveModel = existing_proposal.into();

            if let Some(r#type) = payload.r#type {
                active_proposal.r#type = Set(r#type);
            }
            if let Some(status) = payload.status {
                active_proposal.status = Set(status);
            }
            if let Some(reason) = payload.reason {
                active_proposal.reason = Set(Some(reason));
            }

            match active_proposal.update(&state.db).await {
                Ok(updated_proposal) => {
                    // cache_delete(&state.redis_pool, "proposals").await;
                    // cache_delete(&state.redis_pool, &format!("proposal_{}", payload.id)).await;
                    Ok(ApiResponse::success(updated_proposal))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update proposal: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No proposal found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating proposal: {}",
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
        ApiResponse::Success { data, message: None }
    }

    fn error(message: String) -> Self {
        ApiResponse::Error { data: None, message }
    }
}
