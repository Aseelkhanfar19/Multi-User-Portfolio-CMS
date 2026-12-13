// EducationForm.tsx
// -----------------------------------------------------------------------------
// "Add Your Education" step (Step 1 of 4). UI + client-side validation only:
// no API calls, no storage. Hand the data to your own code through the props.
//
// LOGIC FLOW
//   1. The user types in the fields -> every change goes through `setField`,
//      which updates `values` and clears that field's error message.
//   2. Date inputs are masked to "MM / YYYY" by `formatMonthYear`.
//   3. Ticking "I am currently studying here" clears and disables End Date
//      (its placeholder becomes "Present").
//   4. "Next Step" submits -> `validate` checks required fields + date rules.
//        - errors found -> they are shown and the first invalid field is focused
//        - no errors    -> `onNext(values)` is called (you handle it)
//   5. "Skip for now" calls `onSkip()` without validating anything.
//   6. "Back" is disabled on purpose (this is the first step).
//
// Colors: #182678 (primary) and #F5F5F5 (light). White is used for the card,
// and red only for required marks / error messages.
// Needs Tailwind v3.1+ (arbitrary values). Font: Inter, with system fallbacks.
// -----------------------------------------------------------------------------

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

/* ------------------------------- Types ------------------------------------ */

// Everything the form collects. Hand this to your backend yourself.
export interface EducationFormData {
    institution: string;
    major: string;
    level: string;
    startDate: string; // "MM / YYYY"
    endDate: string; // "MM / YYYY", or "" when currently studying
    isCurrent: boolean;
    details: string;
}

interface EducationFormProps {
    currentStep?: number; // defaults to 1
    totalSteps?: number; // defaults to 4
    initialValues?: Partial<EducationFormData>; // optional prefill
    onNext?: (data: EducationFormData) => void; // called with valid data
    onSkip?: () => void; // called when "Skip for now" is clicked
}

type FormErrors = Partial<Record<keyof EducationFormData, string>>;

/* ------------------------------ Constants --------------------------------- */

const MAX_DETAILS = 500;

const EDUCATION_LEVELS = [
    "High School",
    "Associate Degree",
    "Bachelor's Degree",
    "Master's Degree",
    "Doctorate (PhD)",
    "Diploma / Certificate",
    "Other",
];

const EMPTY_VALUES: EducationFormData = {
    institution: "",
    major: "",
    level: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    details: "",
};

/* ------------------------------ Helpers ----------------------------------- */

// Keeps only digits and formats them as "MM / YYYY" while the user types.
const formatMonthYear = (raw: string): string => {
    const digits = raw.replace(/\D/g, "").slice(0, 6);
    return digits.length <= 2 ? digits : `${digits.slice(0, 2)} / ${digits.slice(2)}`;
};

// Turns "MM / YYYY" into { month, year }, or null if it is incomplete/invalid.
const parseMonthYear = (value: string): { month: number; year: number } | null => {
    const match = /^(\d{2}) \/ (\d{4})$/.exec(value);
    if (!match) return null;
    const month = Number(match[1]);
    const year = Number(match[2]);
    if (month < 1 || month > 12 || year < 1950 || year > 2100) return null;
    return { month, year };
};

// Checks the whole form and returns an object of error messages (empty = valid).
const validate = (v: EducationFormData): FormErrors => {
    const errors: FormErrors = {};

    if (!v.institution.trim()) errors.institution = "Enter your institution name.";
    if (!v.major.trim()) errors.major = "Enter your major or field of study.";
    if (!v.level) errors.level = "Select your education level.";

    const start = parseMonthYear(v.startDate);
    if (!v.startDate) errors.startDate = "Enter a start date.";
    else if (!start) errors.startDate = "Use the format MM / YYYY.";

    // End date is only checked when the user is NOT currently studying.
    // It is optional (expected dates are fine), but must be valid if filled.
    if (!v.isCurrent && v.endDate) {
        const end = parseMonthYear(v.endDate);
        if (!end) errors.endDate = "Use the format MM / YYYY.";
        else if (start && end.year * 12 + end.month < start.year * 12 + start.month)
            errors.endDate = "End date can't be before the start date.";
    }

    return errors;
};

/* ------------------------------ Component --------------------------------- */

function EducationForm({
    currentStep = 1,
    totalSteps = 4,
    initialValues,
    onNext,
    onSkip,
}: EducationFormProps) {
    /* ---------------------------- Tailwind classes ---------------------------- */
    // All Tailwind classes live in variables to keep the JSX clean.

    // Full-screen page wrapper. overflow-x-hidden guarantees no horizontal scroll.
    const page =
        "min-h-screen w-full overflow-x-hidden bg-[#F5F5F5] flex items-start sm:items-center justify-center " +
        "px-3 py-6 sm:px-6 sm:py-10 font-['Inter',ui-sans-serif,system-ui,sans-serif] text-slate-800";

    // The white card. Fades/slides in once on load (keyframes are defined in <style> below).
    const card =
        "w-full max-w-2xl overflow-hidden rounded-2xl bg-white ring-1 ring-[#182678]/10 " +
        "shadow-[0_12px_40px_-12px_rgba(24,38,120,0.28)] " +
        "animate-[edu-card-in_500ms_ease-out_both] motion-reduce:animate-none";

    // Header (icon + step badge + title + subtitle) with the progress bar pinned to its bottom edge.
    const header = "relative bg-[#F5F5F5]/70 px-5 pt-6 pb-6 sm:px-8 sm:pt-8";
    const headerRow = "flex items-start gap-3 sm:gap-4";
    const headerIcon = "mt-1 h-10 w-10 shrink-0 text-[#182678] sm:h-12 sm:w-12";
    const headerText = "min-w-0"; // min-w-0 lets long text wrap instead of stretching the card
    const stepBadge =
        "inline-flex items-center rounded-full border border-[#182678]/15 bg-white px-3 py-0.5 " +
        "text-[11px] font-medium text-[#182678]/80";
    const title = "mt-2 text-xl font-bold tracking-tight text-[#182678] sm:text-2xl";
    const subtitle = "mt-1 text-sm leading-relaxed text-slate-500";
    const progressTrack = "absolute inset-x-0 bottom-0 h-1 bg-[#182678]/10";
    const progressBar = "h-full rounded-r-full bg-[#182678] transition-[width] duration-700 ease-out motion-reduce:transition-none";

    // Form body
    const body = "space-y-5 px-5 py-6 sm:px-8";
    const label = "mb-1.5 block text-sm font-semibold text-slate-800";
    const requiredMark = "text-red-500";

    // Input wrapper: `group` lets the left icon change color when the input is focused.
    const inputWrap = "group relative";
    const inputIcon =
        "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 " +
        "transition-colors group-focus-within:text-[#182678]";
    const textareaIcon =
        "pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400 " +
        "transition-colors group-focus-within:text-[#182678]";

    // Shared field style. Border color is added separately (normal vs invalid) to avoid class conflicts.
    const fieldBase =
        "block w-full min-w-0 rounded-lg border bg-white py-2.5 pl-10 pr-3 text-sm shadow-sm " +
        "placeholder:text-slate-400 transition duration-200 focus:outline-none focus:ring-4 " +
        "disabled:cursor-not-allowed disabled:bg-[#F5F5F5] disabled:text-slate-400";
    const fieldNormal =
        "border-slate-300 text-slate-900 hover:border-[#182678]/40 focus:border-[#182678] focus:ring-[#182678]/15";
    const fieldInvalid = "border-red-400 text-slate-900 focus:border-red-500 focus:ring-red-500/15";
    const selectExtra = "appearance-none pr-10 cursor-pointer"; // appearance-none hides the native arrow
    const textareaExtra = "min-h-[112px] resize-y pt-3";
    const chevron = "pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500";

    // Start / End date: stacked on mobile, side by side from `sm` up.
    const dateGrid = "grid grid-cols-1 gap-5 sm:grid-cols-2";
    const dateCol = "min-w-0";

    const checkboxRow = "flex w-fit cursor-pointer select-none items-center gap-2.5 text-sm text-slate-600";
    const checkbox =
        "h-4 w-4 shrink-0 cursor-pointer rounded accent-[#182678] " +
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#182678]/40 focus-visible:ring-offset-2";

    const helperRow = "mt-1.5 flex items-center justify-between gap-3 text-xs text-slate-500";
    const errorText =
        "mt-1.5 text-xs font-medium text-red-600 animate-[edu-fade_200ms_ease-out] motion-reduce:animate-none";

    // Footer: on mobile the buttons stack (Next on top); on `sm` and up they sit in one row.
    const footer =
        "flex flex-col-reverse gap-3 border-t border-[#182678]/10 bg-[#F5F5F5]/70 px-5 py-4 " +
        "sm:flex-row sm:items-center sm:justify-between sm:px-8";
    const footerLeft = "grid grid-cols-2 gap-3 sm:flex"; // Back + Skip

    const btnBase =
        "group inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold " +
        "transition duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#182678]/25 " +
        "active:scale-[0.98] motion-reduce:transition-none";
    const btnPrimary = "w-full bg-[#182678] text-white shadow-sm hover:bg-[#182678]/90 hover:shadow-md sm:w-auto";
    const btnSecondary =
        "border border-slate-300 bg-white text-slate-700 hover:border-[#182678]/50 hover:text-[#182678] " +
        // Disabled look (used by the Back button): faded, no hover/press effects
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-slate-300 " +
        "disabled:hover:text-slate-700 disabled:active:scale-100";
    const arrow = "h-4 w-4 transition-transform duration-200 group-hover:translate-x-1";

    /* -------------------------------- State ---------------------------------- */

    const [values, setValues] = useState<EducationFormData>({ ...EMPTY_VALUES, ...initialValues });
    const [errors, setErrors] = useState<FormErrors>({});
    const [progress, setProgress] = useState(0); // starts at 0 so the bar animates to its width on load
    const formRef = useRef<HTMLFormElement>(null);

    // Animates the progress bar from 0% to (currentStep / totalSteps) after the first paint.
    useEffect(() => {
        const id = requestAnimationFrame(() => setProgress((currentStep / totalSteps) * 100));
        return () => cancelAnimationFrame(id);
    }, [currentStep, totalSteps]);

    /* ------------------------------- Handlers -------------------------------- */

    // Updates one field and removes that field's error as soon as the user edits it.
    const setField = <K extends keyof EducationFormData>(key: K, value: EducationFormData[K]) => {
        setValues((prev) => ({ ...prev, [key]: value }));
        setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
    };

    // Plain text / select / textarea fields.
    const handleText =
        (key: "institution" | "major" | "level" | "details") =>
        (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            setField(key, e.target.value);

    // Date fields: apply the "MM / YYYY" mask.
    const handleDate = (key: "startDate" | "endDate") => (e: ChangeEvent<HTMLInputElement>) =>
        setField(key, formatMonthYear(e.target.value));

    // "I am currently studying here": clear the end date and disable the input.
    const handleCurrent = (e: ChangeEvent<HTMLInputElement>) => {
        const checked = e.target.checked;
        setValues((prev) => ({ ...prev, isCurrent: checked, endDate: checked ? "" : prev.endDate }));
        if (checked) setErrors((prev) => ({ ...prev, endDate: undefined }));
    };

    // Next Step: validate -> show errors, or pass the clean data to the parent.
    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const found = validate(values);
        setErrors(found);

        if (Object.keys(found).length > 0) {
            // Wait for React to render aria-invalid, then focus the first invalid field.
            requestAnimationFrame(() =>
                formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
            );
            return;
        }

        onNext?.({
            ...values,
            institution: values.institution.trim(),
            major: values.major.trim(),
            details: values.details.trim(),
        });
    };

    // Returns the field class for the normal or invalid state.
    const fieldClass = (key: keyof EducationFormData, extra = "") =>
        `${fieldBase} ${errors[key] ? fieldInvalid : fieldNormal} ${extra}`;

    /* -------------------------------- Render --------------------------------- */

    return (
        <div className={page}>
            {/* Keyframes used by the animate-[...] classes above (no tailwind.config changes needed) */}
            <style>{`
                @keyframes edu-card-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
                @keyframes edu-fade { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
            `}</style>

            <section className={card} aria-labelledby="edu-title">
                {/* ------------------------------ Header ------------------------------ */}
                <header className={header}>
                    <div className={headerRow}>
                        <CapIcon className={headerIcon} />
                        <div className={headerText}>
                            <span className={stepBadge}>
                                Step {currentStep} of {totalSteps}
                            </span>
                            <h1 id="edu-title" className={title}>
                                Add your education
                            </h1>
                            <p className={subtitle}>
                                Tell us about your educational background to help personalize your career
                                opportunities.
                            </p>
                        </div>
                    </div>

                    {/* Progress bar: its width grows from 0 to the current step share */}
                </header>

                {/* noValidate: we show our own error messages instead of the browser's */}
                <form ref={formRef} onSubmit={handleSubmit} noValidate>
                    {/* ------------------------------- Body ------------------------------- */}
                    <div className={body}>
                        {/* Institution name */}
                        <div>
                            <label htmlFor="edu-institution" className={label}>
                                Institution name <span className={requiredMark}>*</span>
                            </label>
                            <div className={inputWrap}>
                                <BuildingIcon className={inputIcon} />
                                <input
                                    id="edu-institution"
                                    type="text"
                                    autoComplete="organization"
                                    placeholder="e.g. Stanford University"
                                    value={values.institution}
                                    onChange={handleText("institution")}
                                    aria-invalid={!!errors.institution}
                                    aria-describedby={errors.institution ? "edu-institution-error" : undefined}
                                    className={fieldClass("institution")}
                                />
                            </div>
                            {errors.institution && (
                                <p id="edu-institution-error" role="alert" className={errorText}>
                                    {errors.institution}
                                </p>
                            )}
                        </div>

                        {/* Major / field of study */}
                        <div>
                            <label htmlFor="edu-major" className={label}>
                                Major / field of study <span className={requiredMark}>*</span>
                            </label>
                            <div className={inputWrap}>
                                <BookIcon className={inputIcon} />
                                <input
                                    id="edu-major"
                                    type="text"
                                    placeholder="e.g. Computer Science"
                                    value={values.major}
                                    onChange={handleText("major")}
                                    aria-invalid={!!errors.major}
                                    aria-describedby={errors.major ? "edu-major-error" : undefined}
                                    className={fieldClass("major")}
                                />
                            </div>
                            {errors.major && (
                                <p id="edu-major-error" role="alert" className={errorText}>
                                    {errors.major}
                                </p>
                            )}
                        </div>

                        {/* Education level (native select = best mobile experience) */}
                        <div>
                            <label htmlFor="edu-level" className={label}>
                                Education level <span className={requiredMark}>*</span>
                            </label>
                            <div className={inputWrap}>
                                <CapIcon className={inputIcon} />
                                <select
                                    id="edu-level"
                                    value={values.level}
                                    onChange={handleText("level")}
                                    aria-invalid={!!errors.level}
                                    aria-describedby={errors.level ? "edu-level-error" : undefined}
                                    // Grey text while the placeholder option is selected
                                    className={fieldClass(
                                        "level",
                                        `${selectExtra} ${values.level ? "" : "!text-slate-400"}`
                                    )}
                                >
                                    <option value="" disabled>
                                        Select education level (e.g., Bachelor's, Master's...)
                                    </option>
                                    {EDUCATION_LEVELS.map((level) => (
                                        <option key={level} value={level} className="text-slate-900">
                                            {level}
                                        </option>
                                    ))}
                                </select>
                                <ChevronIcon className={chevron} />
                            </div>
                            {errors.level && (
                                <p id="edu-level-error" role="alert" className={errorText}>
                                    {errors.level}
                                </p>
                            )}
                        </div>

                        {/* Start + End dates */}
                        <div className={dateGrid}>
                            <div className={dateCol}>
                                <label htmlFor="edu-start" className={label}>
                                    Start date <span className={requiredMark}>*</span>
                                </label>
                                <div className={inputWrap}>
                                    <CalendarIcon className={inputIcon} />
                                    <input
                                        id="edu-start"
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="MM / YYYY"
                                        value={values.startDate}
                                        onChange={handleDate("startDate")}
                                        aria-invalid={!!errors.startDate}
                                        aria-describedby={errors.startDate ? "edu-start-error" : undefined}
                                        className={fieldClass("startDate")}
                                    />
                                </div>
                                {errors.startDate && (
                                    <p id="edu-start-error" role="alert" className={errorText}>
                                        {errors.startDate}
                                    </p>
                                )}
                            </div>

                            <div className={dateCol}>
                                <label htmlFor="edu-end" className={label}>
                                    End date (or expected)
                                </label>
                                <div className={inputWrap}>
                                    <CalendarIcon className={inputIcon} />
                                    <input
                                        id="edu-end"
                                        type="text"
                                        inputMode="numeric"
                                        // Disabled while "currently studying" is ticked
                                        disabled={values.isCurrent}
                                        placeholder={values.isCurrent ? "Present" : "MM / YYYY (or present)"}
                                        value={values.endDate}
                                        onChange={handleDate("endDate")}
                                        aria-invalid={!!errors.endDate}
                                        aria-describedby={errors.endDate ? "edu-end-error" : undefined}
                                        className={fieldClass("endDate")}
                                    />
                                </div>
                                {errors.endDate && (
                                    <p id="edu-end-error" role="alert" className={errorText}>
                                        {errors.endDate}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Currently studying checkbox */}
                        <label className={checkboxRow}>
                            <input
                                type="checkbox"
                                checked={values.isCurrent}
                                onChange={handleCurrent}
                                className={checkbox}
                            />
                            I am currently studying here
                        </label>

                        {/* Details (optional) with a live character counter */}
                        <div>
                            <label htmlFor="edu-details" className={label}>
                                Details (optional)
                            </label>
                            <div className={inputWrap}>
                                <LinesIcon className={textareaIcon} />
                                <textarea
                                    id="edu-details"
                                    maxLength={MAX_DETAILS}
                                    placeholder="Describe your achievements, honors, relevant coursework, or thesis topic..."
                                    value={values.details}
                                    onChange={handleText("details")}
                                    aria-describedby="edu-details-count"
                                    className={fieldClass("details", textareaExtra)}
                                />
                            </div>
                            <div className={helperRow}>
                                <span>Up to {MAX_DETAILS} characters</span>
                                <span id="edu-details-count" aria-live="polite">
                                    {values.details.length} / {MAX_DETAILS}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* ------------------------------ Footer ------------------------------ */}
                    <footer className={footer}>
                        <div className={footerLeft}>
                            {/* Back is disabled on purpose: this is the first step */}
                            <button type="button" disabled className={`${btnBase} ${btnSecondary}`}>
                                Back
                            </button>
                            {/* Skip: no validation, the parent decides what happens next */}
                            <button type="button" onClick={onSkip} className={`${btnBase} ${btnSecondary}`}>
                                Skip for now
                            </button>
                        </div>

                        {/* Next: submits the form (validation runs in handleSubmit) */}
                        <button type="submit" className={`${btnBase} ${btnPrimary}`}>
                            Next step
                            <ArrowIcon className={arrow} />
                        </button>
                    </footer>
                </form>
            </section>
        </div>
    );
}

export default EducationForm;

/* ------------------------------- Icons ------------------------------------ */
// Inline SVGs so the file works on its own. To use asset files instead, move each
// one into its own .svg/.tsx file in your assets folder and import it here.
// They use `currentColor`, so Tailwind text colors control them.

type IconProps = { className?: string };

const svgProps = {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
};

// Graduation cap (header + education level field)
function CapIcon({ className }: IconProps) {
    return (
        <svg {...svgProps} className={className}>
            <path d="M22 10 12 5 2 10l10 5 10-5z" />
            <path d="M6 12v5c3 2 9 2 12 0v-5" />
            <path d="M22 10v6" />
        </svg>
    );
}

// Institution (columns)
function BuildingIcon({ className }: IconProps) {
    return (
        <svg {...svgProps} className={className}>
            <path d="M3 22h18" />
            <path d="M6 18v-7M10 18v-7M14 18v-7M18 18v-7" />
            <path d="M12 2 20 7H4z" />
        </svg>
    );
}

// Open book (major)
function BookIcon({ className }: IconProps) {
    return (
        <svg {...svgProps} className={className}>
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
    );
}

// Calendar (dates)
function CalendarIcon({ className }: IconProps) {
    return (
        <svg {...svgProps} className={className}>
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
    );
}

// Text lines (details)
function LinesIcon({ className }: IconProps) {
    return (
        <svg {...svgProps} className={className}>
            <path d="M17 10H3M21 6H3M21 14H3M17 18H3" />
        </svg>
    );
}

// Select arrow
function ChevronIcon({ className }: IconProps) {
    return (
        <svg {...svgProps} className={className}>
            <path d="m6 9 6 6 6-6" />
        </svg>
    );
}

// Next button arrow
function ArrowIcon({ className }: IconProps) {
    return (
        <svg {...svgProps} className={className}>
            <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
    );
}