use anyhow::Result;
use deadpool_redis::Pool as RedisPool;
use sea_orm::{
    ActiveModelTrait, ColumnTrait, EntityTrait, QueryFilter, QueryOrder, Set,
};
use serde::{Deserialize, Serialize};
use tauri::{command, State};
use crate::AppState;
use crate::handler::redis::{cache_delete, cache_get, cache_set};

use entity::maintenance::{self, ActiveModel as MaintenanceActiveModel, Entity as Maintenance};

#[derive(Deserialize)]
pub struct CreateMaintenanceRequest {
    ride_id: String,
    staff_id: String,
    problem: String,
    status: String,
    report: Option<String>,
}

#[tauri::command]
pub async fn create_maintenance(
    state: State<'_, AppState>,
    payload: CreateMaintenanceRequest,
) -> Result<ApiResponse<maintenance::Model>, String> {

    let last_maintenance = Maintenance::find()
        .order_by_desc(maintenance::Column::Id)
        .one(&state.db)
        .await
        .map_err(|err| format!("Database error: {}", err))?;

    let new_id = match last_maintenance {
        Some(last) => {
            let last_id_num: i32 = last.id[2..].parse().unwrap_or(0);
            format!("MT{:03}", last_id_num + 1)
        }
        None => "MT001".to_string(),
    };

    let new_maintenance = MaintenanceActiveModel {
        id: Set(new_id.clone()),
        ride_id: Set(payload.ride_id),
        staff_id: Set(payload.staff_id),
        problem: Set(payload.problem),
        status: Set(payload.status),
        report: Set(payload.report),
    };

    match new_maintenance.insert(&state.db).await {
        Ok(maintenance) => {
            // cache_delete(&state.redis_pool, &format!("maintenances_{}", maintenance.ride_id)).await;
            // cache_set(&state.redis_pool, &format!("maintenance_{}", new_id), &maintenance, 60).await;

            Ok(ApiResponse::success(maintenance))
        }
        Err(err) => Ok(ApiResponse::error(format!(
            "Failed to create maintenance: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn get_all_maintenances(
    state: State<'_, AppState>,
) -> Result<ApiResponse<Vec<maintenance::Model>>, String> {
    let cache_key = "all_maintenances".to_string();

    // if let Some(cached_data) = cache_get::<Vec<maintenance::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning all maintenances from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Maintenance::find()
        .order_by_desc(maintenance::Column::Id)
        .all(&state.db)
        .await
    {
        Ok(maintenances) => {
            // cache_set(&state.redis_pool, &cache_key, &maintenances, 60).await;
            Ok(ApiResponse::success(maintenances))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct GetMaintenanceRequest {
    id: String,
}

#[tauri::command]
pub async fn get_maintenance_by_id(
    state: State<'_, AppState>,
    payload: GetMaintenanceRequest,
) -> Result<ApiResponse<maintenance::Model>, String> {
    let cache_key = format!("maintenances_by_maintenance_{}", payload.id);

    // if let Some(cached_data) = cache_get::<maintenance::Model>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning maintenances by maintenance ID from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Maintenance::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(maintenance)) => {
            // cache_set(&state.redis_pool, &cache_key, &maintenance, 60).await;
            Ok(ApiResponse::success(maintenance))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No maintenance found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while fetching maintenance: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn get_maintenance_by_staffid(
    state: State<'_, AppState>,
    payload: GetMaintenanceRequest,
) -> Result<ApiResponse<Vec<maintenance::Model>>, String> {
    let cache_key = format!("maintenances_by_staff_{}", payload.id);

    // if let Some(cached_data) = cache_get::<Vec<maintenance::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning maintenances by staff ID from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Maintenance::find()
        .filter(maintenance::Column::StaffId.eq(payload.id))
        .all(&state.db)
        .await
    {
        Ok(maintenances) => {
            // cache_set(&state.redis_pool, &cache_key, &maintenances, 60).await;
            Ok(ApiResponse::success(maintenances))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[tauri::command]
pub async fn get_maintenance_by_rideid(
    state: State<'_, AppState>,
    payload: GetMaintenanceRequest,
) -> Result<ApiResponse<Vec<maintenance::Model>>, String> {
    let cache_key = format!("maintenances_by_ride_{}", payload.id);

    // if let Some(cached_data) = cache_get::<Vec<maintenance::Model>>(&state.redis_pool, &cache_key).await {
    //     println!("Cache hit: Returning maintenances by ride ID from Redis");
    //     return Ok(ApiResponse::success(cached_data));
    // }

    match Maintenance::find()
        .filter(maintenance::Column::RideId.eq(payload.id))
        .all(&state.db)
        .await
    {
        Ok(maintenances) => {
            // cache_set(&state.redis_pool, &cache_key, &maintenances, 60).await;
            Ok(ApiResponse::success(maintenances))
        }
        Err(err) => Ok(ApiResponse::error(format!("Database error: {}", err))),
    }
}

#[derive(Deserialize)]
pub struct UpdateMaintenanceStatusRequest {
    maintenance_id: String,
    status: String,
    staff_id: String,
    report: Option<String>,
}

#[tauri::command]
pub async fn update_maintenance_status(
    state: State<'_, AppState>,
    payload: UpdateMaintenanceStatusRequest,
) -> Result<ApiResponse<maintenance::Model>, String> {
    match Maintenance::find_by_id(payload.maintenance_id.clone()).one(&state.db).await {
        Ok(Some(existing_maintenance)) => {
            let mut active_maintenance: MaintenanceActiveModel = existing_maintenance.into();
            active_maintenance.status = Set(payload.status);
            active_maintenance.staff_id = Set(payload.staff_id);
            active_maintenance.report = Set(payload.report);

            match active_maintenance.update(&state.db).await {
                Ok(updated_maintenance) => {
                    // cache_delete(&state.redis_pool, &format!("all_maintenances")).await;
                    // cache_delete(&state.redis_pool, &format!("maintenance_{}", payload.maintenance_id)).await;
                    // cache_set(&state.redis_pool, &format!("maintenance_{}", payload.maintenance_id), &updated_maintenance, 60).await;
                    
                    Ok(ApiResponse::success(updated_maintenance))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update maintenance status: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No maintenance found with ID: {}",
            payload.maintenance_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating maintenance status: {}",
            err
        ))),
    }
}


#[derive(Deserialize)]
pub struct UpdateMaintenanceRequest {
    maintenance_id: String,
    staff_id: String,
    problem: String
}

#[tauri::command]
pub async fn update_maintenance(
    state: State<'_, AppState>,
    payload: UpdateMaintenanceRequest,
) -> Result<ApiResponse<maintenance::Model>, String> {
    match Maintenance::find_by_id(payload.maintenance_id.clone()).one(&state.db).await {
        Ok(Some(existing_maintenance)) => {
            let mut active_maintenance: MaintenanceActiveModel = existing_maintenance.into();
            active_maintenance.staff_id = Set(payload.staff_id);
            active_maintenance.problem = Set(payload.problem);

            match active_maintenance.update(&state.db).await {
                Ok(updated_maintenance) => {
                    // cache_delete(&state.redis_pool, &format!("all_maintenances")).await;
                    // cache_delete(&state.redis_pool, &format!("maintenance_{}", payload.maintenance_id)).await;
                    // cache_set(&state.redis_pool, &format!("maintenance_{}", payload.maintenance_id), &updated_maintenance, 60).await;
                    
                    Ok(ApiResponse::success(updated_maintenance))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update maintenance status: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No maintenance found with ID: {}",
            payload.maintenance_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating maintenance status: {}",
            err
        ))),
    }
}

#[derive(Deserialize)]
pub struct UpdateReportRequest {
    maintenance_id: String,
    report: Option<String>,
}

#[tauri::command]
pub async fn update_report(
    state: State<'_, AppState>,
    payload: UpdateReportRequest,
) -> Result<ApiResponse<maintenance::Model>, String> {
    match Maintenance::find_by_id(payload.maintenance_id.clone()).one(&state.db).await {
        Ok(Some(existing_maintenance)) => {
            let mut active_maintenance: MaintenanceActiveModel = existing_maintenance.into();
            active_maintenance.report = Set(payload.report);

            match active_maintenance.update(&state.db).await {
                Ok(updated_maintenance) => {
                    // cache_delete(&state.redis_pool, &format!("all_maintenances")).await;
                    // cache_delete(&state.redis_pool, &format!("maintenance_{}", payload.maintenance_id)).await;
                    // cache_set(&state.redis_pool, &format!("maintenance_{}", payload.maintenance_id), &updated_maintenance, 60).await;
                    
                    Ok(ApiResponse::success(updated_maintenance))
                }
                Err(err) => Ok(ApiResponse::error(format!(
                    "Failed to update maintenance status: {}",
                    err
                ))),
            }
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No maintenance found with ID: {}",
            payload.maintenance_id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while updating maintenance status: {}",
            err
        ))),
    }
}

#[tauri::command]
pub async fn delete_maintenance_by_id(
    state: State<'_, AppState>,
    payload: GetMaintenanceRequest,
) -> Result<ApiResponse<String>, String> {
    match Maintenance::find_by_id(payload.id.clone()).one(&state.db).await {
        Ok(Some(_)) => {
            Maintenance::delete_by_id(payload.id.clone()).exec(&state.db).await.map_err(|err| {
                format!("Failed to delete maintenance: {}", err)
            })?;

            Ok(ApiResponse::success(format!("Maintenance with ID {} deleted", payload.id)))
        }
        Ok(None) => Ok(ApiResponse::error(format!(
            "No Maintenance found with ID: {}",
            payload.id
        ))),
        Err(err) => Ok(ApiResponse::error(format!(
            "Database error while deleting Maintenance: {}",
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
