import "./App.css";
import LandingPage from "./pages/landingPage";
import SignUp from "./pages/signup";
import SignIn from "./pages/login";
import ProfileSetup from "./pages/profileSetup";
import { BrowserRouter, Routes, Route } from "react-router-dom";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<SignIn />} />

        <Route>
          <Route path="/profile-setup" element={<ProfileSetup />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
   
}

export default App;

/* 
1- Start the profile setup page after the user has successfully signed up.
2- make the components of the profile setup page.
3- make the horizontal stepper component to show the user where they are in the signup process, and what steps are left.
4- check the id and the automatice increment 
5- make the helper function of profile setup to check if the user has completed the profile setup or not, and if not, redirect them to the profile setup page.
*/