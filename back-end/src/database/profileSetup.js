import pool from "./db.js";


async function addEducation(userID,educationData){
    try{
        const sqlCommand =`
            INSERT INTO education (
            user_id,
            institution_name,
            start_date,
            end_date,
            education_level,
            education_status,
            major,
            details) 
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8);`;

        const values = [
            userID,
            educationData.institution_name,
            educationData.start_date,
            educationData.end_date,
            educationData.education_level,
            educationData.education_status,
            educationData.major,
            educationData.details
        ];

        const result = await pool.query(sqlCommand, values);
        return result.rowCount; //return number of rows affected (1 if successful, 0 if not)

    }
    catch(error){
        console.error("Error adding education:", error);
        throw error;
    }

}

async function addExperience(userID,experienceData){
    try{
        const sqlCommand =`INSERT INTO work_experience (
        user_id,
        company_name,
        job_title,
        start_date,
        end_date,
        details,
        is_current,
        employment_type) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`;

        const values = [
            userID,
            experienceData.company_name,
            experienceData.job_title,
            experienceData.start_date,
            experienceData.end_date,
            experienceData.details,
            experienceData.is_current,
            experienceData.employment_type
        ];

        const result = await pool.query(sqlCommand, values);
        return result.rowCount;
    }
    catch(error){
        console.error("Error adding experience:", error);
        throw error;
    }
}

async function addSkills(userID,skillsData){
    try{
        const sqlCommand = `INSERT INTO users_skills(user_id,tech_id) VALUES ($1,$2)`;

        const values = [
            userID,
            skillsData.tech_id
        ];
        const result = await pool.query(sqlCommand, values);
        return result.rowCount;
    }
    catch(error){
        console.error("Error while adding skills: ",error);
        throw error;
    }    
}

async function addOtherInfo(userID,otherInfoData){
    try{
        const sqlCommand = `INSERT INTO profiles(user_id,specialization,overview) VALUES ($1,$2,$3)`;

        const values = [
            userID,
            otherInfoData.specialization,
            otherInfoData.overview
        ];  

        const result = await pool.query(sqlCommand, values);
        return result.rowCount;

    }
    catch(error){
        console.error("Error while adding other info: ",error);
        throw error;
    }
}


export default{
    addEducation,
    addExperience,
    addSkills,
    addOtherInfo
}