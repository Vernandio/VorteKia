use deadpool_redis::{ Config as RedisConfig, Pool as RedisPool, Runtime};
use dotenv::dotenv;
use rust_decimal::Decimal;
use sea_orm::{Database, DatabaseConnection};
use serde::{Deserialize, Serialize};
use std::env;
use std::sync::Mutex;
use tauri::{Manager, State};


pub mod service{
    pub mod post;
    pub mod customer;
    pub mod restaurant;
    pub mod store;
    pub mod ride;
    pub mod staff;
    pub mod proposal;
    pub mod menu;
    pub mod souvenir;
    pub mod lostandfounditem;
    pub mod queue;
    pub mod maintenance;
    pub mod chat;
    pub mod message;
    pub mod broadcast;
    pub mod notification;
    pub mod transaction;
}

pub mod handler{
    pub mod redis;
}

use service::post::{create_post, delete_post, get_all_posts, update_post};
use service::customer::{create_customer, get_customer_by_id, update_balance, get_all_customers};
use service::restaurant::{create_restaurant, get_all_restaurants, get_restaurant_by_id, update_restaurant, update_restaurant_status, delete_restaurant_by_id, get_restaurant_by_chefid, get_restaurant_by_waiterid};
use service::store::{create_store, get_all_stores, get_store_by_id, update_store, update_store_status, delete_store_by_id, get_store_by_staffid};
use service::ride::{create_ride, get_all_rides, get_ride_by_id, update_ride, update_ride_status, delete_ride_by_id, get_ride_by_staffid};
use service::staff::{db_check, create_staff, get_all_staff, get_staff_by_id, update_staff, delete_staff_by_id, staff_login, get_all_staff_by_role};
use service::proposal::{create_proposal, get_all_proposals, get_proposal_by_id, update_proposal};
use service::menu::{create_menu, get_all_menu_by_restaurant, get_menu_by_id, update_menu, delete_menu_by_id};
use service::souvenir::{create_souvenir, get_all_souvenirs_by_store, get_souvenir_by_id, update_souvenir, delete_souvenir_by_id};
use service::lostandfounditem::{create_lost_and_found_item, get_all_lost_and_found_items, get_lost_and_found_item_by_id, update_lost_and_found_item_status, update_lost_and_found_item};
use service::queue::{create_queue, get_all_queue_by_ride_id, get_all_queue_by_customer_id, update_queue_status, delete_queue_by_id};
use service::maintenance::{create_maintenance, get_all_maintenances, get_maintenance_by_id, get_maintenance_by_staffid, update_maintenance_status, get_maintenance_by_rideid, delete_maintenance_by_id, update_maintenance, update_report};
use service::chat::{create_chat, get_all_chats, get_chat_by_customer};
use service::message::{create_message, get_new_messages};
use service::broadcast::{create_broadcast, get_all_broadcasts};
use service::notification::{create_notification, get_all_notifications};
use service::transaction::{create_transaction, get_all_transactions, get_transaction_by_type, get_transaction_by_customer, get_transaction_by_place, update_transaction_status};

struct AppState {
    db: DatabaseConnection,
    redis_pool: RedisPool,
}

#[derive(Serialize, Deserialize, Clone)]
struct User{
    id: String,
    name: String,
    balance: Decimal,
}

struct CurrentUser{
    user: Mutex<Option<User>>,
}

#[derive(Serialize, Deserialize, Clone)]
struct Staff{
    id: String,
    name: String,
    password: String,
    role: String,
    division: String
}

struct CurrentStaff{
    staff: Mutex<Option<Staff>>,
}

#[tauri::command]
fn get_current_user(current_user: State<CurrentUser>) -> Option<User>{
    return current_user.user.lock().unwrap().clone();
}

#[tauri::command]
fn login_user(user: User, current_user: State<CurrentUser>){
    let mut logged_user = current_user.user.lock().unwrap();
    *logged_user = Some(user);
}

#[tauri::command]
fn logout_user(current_user: State<CurrentUser>){
    current_user.user.lock().unwrap().take();
}

#[tauri::command]
fn get_current_staff(current_staff: State<CurrentStaff>) -> Option<Staff>{
    return current_staff.staff.lock().unwrap().clone();
}

#[tauri::command]
fn login_staff(staff: Staff, current_staff: State<CurrentStaff>){
    let mut logged_staff = current_staff.staff.lock().unwrap();
    *logged_staff = Some(staff);
}

#[tauri::command]
fn logout_staff(current_staff: State<CurrentStaff>){
    current_staff.staff.lock().unwrap().take();
}

#[tauri::command]
fn greet(){
    println!("Hello from Rust!");
}

#[tauri::command]
fn handle_ui_request(state: State<'_, AppState>) -> Result<ApiResponse<String>, String> {
    dotenv().ok();
    let app_id: u8 = env::var("APPLICATION_ID")
        .map_err(|_| "APPLICATION_ID not set in .env")?
        .parse()
        .map_err(|_| "Failed to parse APPLICATION_ID")?;

    match app_id {
        1 => {
            Ok(ApiResponse::success("Staff UI".to_string()))
        }
        2 => {
            Ok(ApiResponse::success("Ride UI".to_string()))
        }
        3 => {
            Ok(ApiResponse::success("Restaurant UI".to_string()))
        }
        4 => {
            Ok(ApiResponse::success("Store UI".to_string()))
        }
        5 => {
            Ok(ApiResponse::success("Customer UI".to_string()))
        }
        _ => Err("Invalid APPLICATION_ID".to_string()),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            dotenv().ok();

            let database_url = env::var("DATABASE_URL").expect("DATABASE_URL must be set");
            let redis_url = env::var("REDIS_URL").expect("REDIS_URL must be set");

            let rt = tokio::runtime::Runtime::new().unwrap();

            let db = rt
                .block_on(Database::connect(&database_url))
                .expect("Failed to connect to database");

            let redis_cfg = RedisConfig::from_url(redis_url);
            let redis_pool = redis_cfg
                .create_pool(Some(Runtime::Tokio1))
                .expect("Failed to create Redis pool");
            
            app.manage(AppState { db, redis_pool});
            app.manage(CurrentUser { user: Mutex::new(None) });
            app.manage(CurrentStaff { staff: Mutex::new(None) });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_all_posts,
            create_post,
            delete_post,
            update_post,
            create_customer, 
            get_customer_by_id, 
            update_balance,
            get_all_customers,
            get_current_user,
            login_user,
            logout_user,
            get_current_staff,
            login_staff,
            logout_staff,
            get_all_staff_by_role,
            create_restaurant, 
            get_all_restaurants, 
            get_restaurant_by_id, 
            update_restaurant, 
            update_restaurant_status, 
            delete_restaurant_by_id,
            create_store, 
            get_all_stores, 
            get_store_by_id, 
            update_store, 
            update_store_status,
            delete_store_by_id,
            create_ride, 
            get_all_rides, 
            get_ride_by_id, 
            update_ride, 
            update_ride_status,
            delete_ride_by_id,
            create_staff, 
            get_all_staff, 
            get_staff_by_id, 
            update_staff, 
            delete_staff_by_id,
            staff_login,
            create_proposal,
            get_all_proposals,
            get_proposal_by_id,
            update_proposal,
            create_menu, 
            get_all_menu_by_restaurant, 
            get_menu_by_id, 
            update_menu,
            delete_menu_by_id,
            create_souvenir, 
            get_all_souvenirs_by_store, 
            get_souvenir_by_id, 
            update_souvenir, 
            delete_souvenir_by_id,
            create_lost_and_found_item, 
            get_all_lost_and_found_items, 
            get_lost_and_found_item_by_id, 
            update_lost_and_found_item_status,
            update_lost_and_found_item,
            get_restaurant_by_chefid, 
            get_restaurant_by_waiterid,
            get_store_by_staffid,
            get_ride_by_staffid,
            create_queue, 
            get_all_queue_by_ride_id, 
            get_all_queue_by_customer_id, 
            update_queue_status, 
            delete_queue_by_id,
            create_maintenance, 
            get_all_maintenances, 
            get_maintenance_by_staffid, 
            get_maintenance_by_id,
            update_maintenance_status, 
            get_maintenance_by_rideid,
            delete_maintenance_by_id, 
            update_maintenance,
            update_report,
            create_chat,
            get_all_chats,
            get_chat_by_customer,
            create_message,
            get_new_messages,
            create_broadcast,
            get_all_broadcasts,
            create_notification, 
            get_all_notifications,
            create_transaction, 
            get_all_transactions, 
            get_transaction_by_type,
            get_transaction_by_customer, 
            get_transaction_by_place,
            update_transaction_status,
            greet,
            db_check,
            handle_ui_request
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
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
