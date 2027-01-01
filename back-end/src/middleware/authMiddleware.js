import jwt from "jsonwebtoken";
import userDB from "../database/userMethod.js";
import tokensDB from "../database/tokens.js";
import crypto from "node:crypto";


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

        });

        //store the user data in the request object for further use in the next middleware or route handler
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

async function validateRefreshToken(req, res, next){
        //use refresh token to get new access token
        //check for refresh token in the cookie and if valid , generate new access token and send it back to the client
        //if refresh token is not valid , return 401 Unauthorized and this will force the user to login again
    try{
        const currRefreshToken = req.cookies?.refreshToken;

        if(!currRefreshToken) return res.status(401).json({
            details:"Refresh token is required"
        });

        const hashedToken = crypto
                            .createHash("sha256")
                            .update(currRefreshToken)
                            .digest("hex");

        const currentUserID = await tokensDB.getRefreshToken(hashedToken);
        if(!currentUserID) return res.status(401).json({
            details:"Invalid or expired refresh token"
        });

        req.user = {user_id:currentUserID};
        next();

    }
    catch(error){
        console.error("Refresh token middleware error:", error);
        return res.status(500).json({
            details:"Internal Server Error"
        });
    }




}

async function registeredUser(req,res,next){
    try{
        const currToken = req.cookies?.accessToken;
        if (!currToken) return res.status(401).json({
            details: "Authentication required"
        });

        const decodedToken = jwt.verify(currToken,process.env.JWT_SECRET);

        const userData = await userDB.getUserByID(decodedToken.user_id); //if null will return null value not []
        if (!userData) return res.status(404).json({
            details:"User not found"
        });
        const currentTokenInDB = userData.token_version;
        if(decodedToken.token_version !== currentTokenInDB) return  res.status(401).json({
            details:"Invalid token or Expired"
        });

        req.user = decodedToken;

        next();
    }
    catch(error){
        return res.status(401).json({
            details: "Invalid token or Expired"
        });

    }

}

export default {
    authMiddleware,
    validateRefreshToken,
    registeredUser
}