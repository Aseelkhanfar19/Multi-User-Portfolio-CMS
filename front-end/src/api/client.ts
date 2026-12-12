// this address will be used to make API requests to the backend server
const BASE_URL = import.meta.env.VITE_API_BASE_URL;




/* this method is used to send HTTP requests to the backend server and
 we can use it to send GET, POST, PUT, DELETE requests to the backend server */
export async function sendRequest(endpoint:string, method: string, body?: unknown) {


        if(!BASE_URL) {
            throw new Error("VITE_API_BASE_URL is not defined in the environment variables.");
        }

        // Set up the request options, including the HTTP method and headers
        if(!method || !endpoint) throw new Error("HTTP method or endpoint is not defined.");
        const url = `${BASE_URL}${endpoint}`;// Construct the full URL by appending the endpoint to the base URL
        
        const headers = new Headers(); // Create a new Headers object to hold the request headers

        let requestBody: BodyInit | undefined;

        if (body instanceof FormData) {// Used when sending form data (e.g., file uploads)
            requestBody = body;
        }
        else if (body instanceof URLSearchParams) {// Used when sending URL-encoded data
            requestBody = body;
        }
        else if (body !== undefined) {// Used when sending JSON data
            headers.set('Content-Type', 'application/json');
            requestBody = JSON.stringify(body);
        }
        let response: Response;


        try{//check network errors and handle them gracefully
            response = await fetch(
                url,
                {
                    method: method,
                    credentials:"include", // Include credentials (cookies) in the request
                    headers,
                    //check if body is defined, if yes then convert it to JSON string, otherwise set it to undefined
                    body: requestBody
                }
            );
        }
        catch (error) {
            console.error("Error in sendRequest:", error);
            throw new Error("Unable to connect to the server. Please try again later.");
            
        }

        let data;
        try{ // Attempt to parse the response as JSON
            data = await response.json();
        }
        catch(error){
            console.error("Error parsing JSON response:", error);
            data = null; // Set data to null if JSON parsing fails
            throw new Error("Invalid response from the server. Please try again later.");
        }


        try{
        // Check if the response is successful (status code 200-299)
            if (!response.ok) throw new Error(data.details);
        }
        catch(error){
            console.error("Error in response:", error);
            throw new Error(data.details || "An error occurred while processing the request.");
        }
        
        //  const data = await response.json();

        return data;

}

