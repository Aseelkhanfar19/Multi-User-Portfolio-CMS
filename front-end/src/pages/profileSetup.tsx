import { useState } from "react";
import HorizontalStepper from "../components/profileSetup/HorizontalStepper";
import EducationForm from "../components/profileSetup/EducationForm";

function ProfileSetup() {
    return (
        <div>
            <HorizontalStepper currentStep={0} steps={["Education", "Experience", "Skills","Overview"]}/>
            <EducationForm />
        </div>
    );
}

export default ProfileSetup;