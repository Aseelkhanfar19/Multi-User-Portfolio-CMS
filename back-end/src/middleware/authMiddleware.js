import jwt from "jsonwebtoken";
import userDB from "../database/userMethod.js";


async function authMiddleware(req, res, next) {
    try{
        // Get the token from the request cookies
        const token = req.cookies?.accessToken;
        //2- If no token is provided in the request cookies, return 401 Unauthorized
        if (!token) {
            return res.status(401).json({
                details: "Unauthorized user"
            });
        }

        // Verify the token
        // if the token is valid , return payload , if not valid or expired , throw error
        const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

        const userData = await userDB.getUserByID(decodedToken.user_id); //if null will return null value not []
        if (!userData) return res.status(404).json({
            details:"User not found"
        });
        const currentTokenInDB = userData.token_version;
        if(decodedToken.token_version !== currentTokenInDB) return  res.status(401).json({
            details:"Invalid token or Expired"
        })


        req.user = decodedToken;

        next();



    } catch (error) {
        // if the token is invalid or expired , jwt.verify will throw an error and we will catch it here
        return res.status(401).json({
            details: "Invalid token or Expired"
        });
    }


    //3- If header is provided but the token is invalid or expired


}

async function validateOrigin(req, res, next){
    //this middleware will check if the request is coming from the allowed origin (front-end)
    // this to prevent CSRF attacks

}

export default {
    authMiddleware
}