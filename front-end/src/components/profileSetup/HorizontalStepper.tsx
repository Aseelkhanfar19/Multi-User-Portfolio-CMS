// HorizontalStepper.tsx
// (removed the unused `useState` import - the stepper is controlled by the `currentStep` prop)

interface HorizontalStepperProps {
    steps: string[];
    currentStep: number; // 0-based index of the active step
}

function HorizontalStepper({ steps, currentStep }: HorizontalStepperProps) {
    /*
     * STATE STYLES (applied on the <li>)
     * [&>div]  -> styles the circle inside the li
     * [&>span] -> styles the label inside the li
     * after:   -> styles the connector line that comes after each step
     * Colors: #182678 (primary) & #F5F5F5 (light)
     */

    // Current step: white circle, primary border + soft ring, bold label
    const active =
        "after:bg-[#182678]/20 " +
        "[&>div]:bg-white [&>div]:border-[#182678] [&>div]:text-[#182678] [&>div]:ring-4 [&>div]:ring-[#182678]/20 " +
        "[&>span]:text-[#182678] [&>span]:font-semibold";

    // Upcoming step: muted circle, muted label, muted connector
    const inactive =
        "after:bg-[#182678]/20 " +
        "[&>div]:bg-white [&>div]:border-[#182678]/20 [&>div]:text-[#182678]/50 " +
        "[&>span]:text-[#182678]/50";

    // Finished step: filled primary circle, solid primary connector
    const completed =
        "after:bg-[#182678] " +
        "[&>div]:bg-[#182678] [&>div]:border-[#182678] [&>div]:text-[#F5F5F5] " +
        "[&>span]:text-[#182678]";

    // Outer wrapper: full screen width, light background, scrolls horizontally if there are many steps
    // Font: Inter (add the Google Fonts link in index.html, falls back to system fonts)
    const container =
        "w-full bg-[#F5F5F5] px-4 py-6 sm:px-6 lg:px-8 overflow-x-auto font-['Inter',ui-sans-serif,system-ui,sans-serif]";

    // The list: a single row, steps stretch to fill the whole width
    const stepperContainer =
        "flex flex-row items-center w-full min-w-max m-0 p-0 list-none";

    // Base style shared by every step (the <li>)
    // - flex-1 makes each step grow so the line fills the width, last:flex-none keeps the last step compact
    // - [&>div]: = the numbered circle, [&>span]: = the label (label is hidden on mobile to save space)
    // - after: = the connector line, hidden on the last step
    const singleStep =
        "group flex flex-1 last:flex-none items-center gap-2 sm:gap-3 " +
        "[&>div]:flex [&>div]:shrink-0 [&>div]:items-center [&>div]:justify-center " +
        "[&>div]:w-10 [&>div]:h-10 sm:[&>div]:w-12 sm:[&>div]:h-12 " +
        "[&>div]:rounded-full [&>div]:border-2 [&>div]:text-sm sm:[&>div]:text-base [&>div]:font-semibold " +
        "[&>div]:transition-all [&>div]:duration-300 " +
        "[&>span]:hidden sm:[&>span]:block [&>span]:whitespace-nowrap [&>span]:text-sm [&>span]:tracking-wide [&>span]:transition-colors " +
        "after:content-[''] after:flex-1 after:h-0.5 after:min-w-6 after:rounded-full sm:after:mx-3 after:transition-colors after:duration-300 " +
        "last:after:hidden";

    return (
        // <nav> is more semantic than a plain <div> for step navigation
        <nav aria-label="Progress" className={container}>
            {/* <ol> because the steps are ordered */}
            <ol className={stepperContainer}>
                {steps.map((step, index) => {
                    // Decide which state style this step gets
                    const state =
                        index < currentStep
                            ? completed
                            : index === currentStep //if not completed then check if it current step or one of the next steps
                            ? active
                            : inactive;

                    return (
                        <li
                            key={index} // key now sits on the li (the fragment wrapper was removed)
                            className={`${singleStep} ${state}`}
                            aria-current={index === currentStep ? "step" : undefined}
                        >
                            {/* Circle with the step number.
                                To use an icon for completed steps later, render it here
                                when index < currentStep instead of the number. */}
                            <div>{index + 1}</div>

                            {/* Step label (the string you pass in `steps`) */}
                            <span>{step}</span>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}

export default HorizontalStepper;