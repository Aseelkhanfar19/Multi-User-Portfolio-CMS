import "./App.css";
import LandingPage from "./pages/landingPage";
import SignUp from "./pages/signup";
import SignIn from "./pages/login";
import { BrowserRouter, Routes, Route } from "react-router-dom";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<SignIn />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

/* 
1- use navigate to redirect the user to the landing page after successful login or signup
2- create a GUI for completeing the user profile after signup, where the user can add their first name, last name, and other details.
*/