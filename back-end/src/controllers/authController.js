// This File contain the logic of authentication and will contact with DB by userMethods
import userDB from "../database/userMethod.js";
import tokensDB from "../database/tokens.js";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";



//===========================================
// Register Process
//===========================================
async function register(req,res){

    try{

        const userData = req.body;
        const isDataFilled = allDataFilled(userData);
        if(!isDataFilled){
            return res.status(400).json({
                details:"Please Fill All Fields"
            });
        }
        const validUsername = validUsernameFormat(userData.username);
        if(!validUsername) return res.status(400).json({
            details:"Invalid Username"
        });

        const isUsernameExist = await userDB.userExistByUsername(userData.username);

        if (isUsernameExist)
            return res.status(409).json({
                details:"Username is exist"
            });


        const validEmail = validEmailFormat(userData.email);
        const isEmailExist = await userDB.userExistByEmail(userData.email);

        
        if(!validEmail) return res.status(400).json({
            details:"Email is not valid"
        });

        if(isEmailExist)
            return res.status(409).json({
                details:"Email is exist"
            });

        if(userData.password !== userData.conPassword)
            return res.status(400).json({
                details:"Passwords do not match"
            });
        
        const validPassword = validatePasswordStrength(userData.password);
        if(!validPassword)return res.status(400).json({
            details:"Invalid Password"
        });
        

        //hashing password before sending it to DB
        const hashedPassword = await hashPassword(userData.password);

        const formattedData = {
            username : userData.username,
            email: userData.email,
            first_name:userData.first_name,
            last_name:userData.last_name,
            password_hash:hashedPassword
        };

        //send it to DB 
        const registrationResult = await userDB.createUser(formattedData);

        //create a token for the user and send it back to the client
        const accessToken = createToken(registrationResult);
        const refreshToken = generateRefreshToken();
        const tokenHash = crypto
                        .createHash("sha256")
                        .update(refreshToken)
                        .digest("hex"); //hash the refresh token because we want it to be stored in DB in a secure way
        const saveTokenResult = await tokensDB.addRefreshToken(registrationResult.user_id,tokenHash);
        if(saveTokenResult<=0){
            throw new Error("Failed to save refresh token to database");
        }

        //store access token and refresh token in the cookie , to be used in future requests to the server
        res.cookie("accessToken",accessToken,{
            httpOnly:true,
            secure:process.env.NODE_ENV==="production", // only send cookie over HTTPS in production
            sameSite:"lax", // to prevent CSRF attacks
            maxAge:60*60*1000 // 1 hour in milliseconds
        });
        res.cookie("refreshToken",refreshToken,{
            httpOnly:true,
            secure:process.env.NODE_ENV==="production", // only send cookie over HTTPS in production
            sameSite:"lax",// to prevent CSRF attacks
            maxAge:7*24*60*60*1000 // 7 days in milliseconds
        });


        
        return res.status(201).json({
            newData:registrationResult,
            accessToken:Boolean(accessToken),
            refreshToken:Boolean(refreshToken)
        });
  }
  catch(error){
    return res.status(500).json({
        details:`Internal error , ${error.message}.`
    });
  }
}

//===========================================
// Login Process
//===========================================
async function login(req,res){
    try{
        let user;
        // check if all fields filled
        const userData = req.body;
        if (!allDataFilled(userData)){
            return res.status(400).json({
                details:"Please Fill All Fields"
            });
        }

        //Check is user login by email or username
        const emailFormat = validEmailFormat(userData.identifier);
        if(emailFormat){
            //login by email
            user = await userDB.getUserByEmail(userData.identifier);
        }
        else{
            //login by username
            user = await userDB.getUserByUsername(userData.identifier);
        }
        if(!user){
            return res.status(401).json({
                details:"Invalid username/email or password"
            });
        }

        const isPasswordCorrect = await argon2.verify(user.password_hash,userData.password);
        if(!isPasswordCorrect){
            return res.status(401).json({
                details:"Invalid username/email or password"
            });
        }

        //create a token for the user and send it back to the client
        const acessToken = createToken(user);
        const refreshToken = generateRefreshToken();
        const tokenHash = crypto
                        .createHash("sha256")
                        .update(refreshToken)
                        .digest("hex"); //hash the refresh token because we want it to be stored in DB in a secure way

        //save token to database by call the method
        const saveTokenResult = await tokensDB.addRefreshToken(user.user_id,tokenHash);
        if(saveTokenResult<=0){
            throw new Error("Failed to save refresh token to database");
        }
        
        res.cookie("accessToken",acessToken,{
            httpOnly:true,
            secure:process.env.NODE_ENV==="production", // only send cookie over HTTPS in production
            sameSite:"lax", // to prevent CSRF attacks
            maxAge:60*60*1000 // 1 hour in milliseconds
        });
        res.cookie("refreshToken",refreshToken,{
            httpOnly:true,
            secure:process.env.NODE_ENV==="production", // only send cookie over HTTPS in production
            sameSite:"lax",// to prevent CSRF attacks
            maxAge:7*24*60*60*1000 // 7 days in milliseconds
        });




        return res.status(200).json({
            details:"Login Successful",
            userData:{
                user_id:user.user_id,
                username:user.username,
                email:user.email,
                first_name:user.first_name,
                last_name:user.last_name
            },
            accessToken:acessToken,
            refreshToken:refreshToken
        }); //this will be returned to the client and stored in local storage or cookies for future requests
    }
    catch(error){
        return res.status(500).json({
            details:`Internal error , ${error.message}.`
        });
    }

}

async function isUserSignedUp(req,res) {
    return res.status(200).json({
        details:true
    });
    
}






//========================================

function allDataFilled(userData){
    if(Object.keys(userData).length<=0)return false;
    for(let value of Object.values(userData)){
        if (!value || value.trim()==="")return false;
    }
    return true;

} //return T/F

async function hashPassword(password) {

    let password_hashed =await argon2.hash(password);
    return password_hashed;
}

function validatePasswordStrength(password){
    /*
    (?=.{12,}$) => length 12 or more
    (?=.*[A-Z])(?=.*[a-z]) => has at least uppercase character and lowercase character
    (?=.*\d) => has at least one digit
    (?=.*[!@#$%^&*]) => at least one special character
    (?!.*\s) => has no whitespace
    */
    const validFormat = /^(?=.{12,}$)(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*])(?!.*\s).*$/;

    return validFormat.test(password);

}

function validEmailFormat(email){
    const validFormat = /^[^@\s]+@[^@\s]+\.[^@\s]+$/; // [^@\s] => everything except whitespace and @ character
    return validFormat.test(email);
}

function validUsernameFormat(username){
    const validFormat = /^[a-z0-9_.-]{3,20}$/;
    return validFormat.test(username);
}

function createToken(user){

    const payload = {
        user_id:user.user_id,
        token_version:user.token_version
    };
    const secretKey = process.env.JWT_SECRET;
    const options = {
        expiresIn:"5m"
    };
    const token = jwt.sign(payload,secretKey,options);

    return token;

}

function generateRefreshToken(){
    return crypto.randomBytes(64).toString("base64url");
}

function getTokenFromCookie(req,res){

    const accToken = req.cookies?.accessToken;
    const refreshToken = req.cookies?.refreshToken;
    if(!refreshToken) return res.status(401).json({
        details:"Refresh Token is missing"
    });

    if(!accToken) return res.status(401).json({
        details:"Token is missing"
    });
    
    return res.status(200).json({
        accessToken:accToken,
        refreshToken:refreshToken
    });
} //test function to check about the tokens , should be removed in production

async function generateNewAccessToken(req,res){
    //this function will be called when the access token is expired and the refresh token is valid
    try{
        const userData = await userDB.getUserByID(req.user.user_id);
        const currToken = req.cookies?.accessToken;
        if (!currToken) return res.status(401).json({
            details: "Token not found"
        });

        const decodedToken = jwt.decode(currToken);
        const currentTokenInDB = userData.token_version; // token version in database
        if(decodedToken.token_version !== currentTokenInDB) return  res.status(401).json({
            details:"Invalid token or Expired"
        });

        const payloadForNewToken = { //prepare the payload for the new access token
            user_id:userData.user_id,
            token_version:userData.token_version
        };

        const newAccessToken = createToken(payloadForNewToken);
        //store the new access token in the cookie and send it back to the client
        res.cookie("accessToken",newAccessToken,{
            httpOnly:true,
            secure:process.env.NODE_ENV==="production", // only send cookie over HTTPS in production
            sameSite:"lax", // to prevent CSRF attacks
            maxAge:60*60*1000 // 1 hour in milliseconds
        });

        return res.status(200).json({
            details:"New Access Token Generated"
        });
}

catch(error){
    return res.status(400).json({
        details:`Error : ${error.message}`
    });
}

    /*
    1- check user id 
    2- add payload to the new access token
    3- call createToken function to generate new access token
    4- store the new access token in the cookie and send it back to the client
    */
    
}


export default{
    register,
    login,
    validatePasswordStrength,
    allDataFilled,
    hashPassword,
    validEmailFormat,
    createToken,
    validUsernameFormat,
    generateRefreshToken,
    getTokenFromCookie,
    generateNewAccessToken,
    isUserSignedUp
}