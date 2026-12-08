import pool from "./db.js";

async function addRefreshToken(userID,refreshToken){
    //SQL command + 7 days addition
    try{
        const sqlCommand = "INSERT INTO refresh_session(user_id,token_hash,expire_date) VALUES ($1,$2,NOW() + INTERVAL '7 days')";
        const result = await pool.query(sqlCommand,[userID,refreshToken]);
        return result.rowCount;
    }
    catch(error){
        throw error;
    }
    
    

}

async function getRefreshToken(refreshToken){
    try{
        const sqlCommand = "SELECT user_id FROM refresh_session WHERE token_hash=$1 AND expire_date > NOW()";
        const result = await pool.query(sqlCommand,[refreshToken]);
        if(result.rows.length===0){
            return null;
        }
        return result.rows[0].user_id; //return the user_id as a value not object
    }catch(error){
        throw error;
    }

}


export default {
    addRefreshToken,
    getRefreshToken
}