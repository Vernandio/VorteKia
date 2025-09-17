use deadpool_redis::{redis::cmd, Pool as RedisPool};
use serde::{Deserialize, Serialize};
use tokio::time::{sleep, Duration};

#[derive(Serialize, Deserialize)]
struct CachedData<T> {
    data: T,
}

pub async fn cache_set<T: Serialize>(pool: &RedisPool, key: &str, value: &T, ttl: usize) -> Result<(), String> {
    let mut conn = pool.get().await.map_err(|err| format!("Redis error (cache_set - get connection): {}", err))?;

    let json_value = serde_json::to_string(&CachedData { data: value })
        .map_err(|err| format!("Redis error (cache_set - serialization): {}", err))?;

    cmd("SETEX")
        .arg(&[key, &ttl.to_string(), &json_value])
        .query_async::<()>(&mut conn)
        .await
        .map_err(|err| format!("Redis error (cache_set - SETEX): {}", err))?;

    Ok(())
}

pub async fn cache_get<T: for<'de> Deserialize<'de>>(pool: &RedisPool, key: &str) -> Option<T> {
    let mut conn = pool.get().await.ok()?;

    let cached_data: Option<String> = cmd("GET")
        .arg(&[key])
        .query_async(&mut conn)
        .await
        .ok()?;

    cached_data
        .and_then(|json_str| serde_json::from_str::<CachedData<T>>(&json_str).ok())
        .map(|wrapper| wrapper.data)
}

pub async fn cache_delete(pool: &RedisPool, key: &str) -> Result<(), String> {
    let mut conn = pool.get().await.map_err(|err| format!("Redis error (cache_delete - get connection): {}", err))?;

    cmd("DEL")
        .arg(&[key])
        .query_async::<()>(&mut conn)
        .await
        .map_err(|err| format!("Redis error (cache_delete - DEL): {}", err))?;

    Ok(())
}

pub async fn cache_set_with_retry<T: Serialize>(
    pool: &RedisPool, 
    key: &str, 
    value: &T, 
    ttl: usize, 
    retries: u32
) -> Result<(), String> {
    for _ in 0..retries {
        if let Err(e) = cache_set(pool, key, value, ttl).await {
            eprintln!("Failed to set cache, retrying... Error: {}", e);
            sleep(Duration::from_secs(1)).await;
            continue;
        }
        return Ok(());
    }
    Err("Max retries reached".to_string())
}

