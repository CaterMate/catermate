// ==========================================
// GOOGLE APPS SCRIPT WEB APP URL
// ==========================================

const GOOGLE_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbx3Vo8p2fUkNrtUAzKUdgH-VUwpNaE0vmWp_k-Bm5-q1hlZpDnzvOOJk7MLkbGC8_U9HA/exec";


// ==========================================
// BOOKING FORM LOCK / UNLOCK
// ==========================================

function setBookingLocked(locked) {

    const bookingCard =
        document.querySelector(".booking-card");

    const bookingForm =
        document.getElementById("bookingForm");

    if (!bookingCard || !bookingForm) return;

    bookingCard.classList.toggle(
        "form-locked",
        locked
    );

    bookingForm.setAttribute(
        "aria-disabled",
        locked ? "true" : "false"
    );

    const fields =
        bookingForm.querySelectorAll(
            "input, select, textarea, button"
        );

    fields.forEach(field => {
        field.disabled = locked;
    });
}


// Lock when page opens
document.addEventListener("DOMContentLoaded", function () {
    setBookingLocked(true);
});


// ==========================================
// HIGHLIGHT ALL JOBS
// ==========================================

let highlightTimer = null;

function highlightAllJobs() {

    const bookingCard =
        document.querySelector(".booking-card");

    if (
        !bookingCard ||
        !bookingCard.classList.contains("form-locked")
    ) {
        return;
    }

    const jobCards =
        document.querySelectorAll(
            "#jobList .job-card"
        );

    if (!jobCards.length) return;

    jobCards.forEach(card => {
        card.classList.remove("job-highlight");
    });

    jobCards.forEach(card => {
        card.classList.add("job-highlight");
    });

    clearTimeout(highlightTimer);

    highlightTimer =
        setTimeout(function () {

            jobCards.forEach(card => {
                card.classList.remove("job-highlight");
            });

        }, 2500);
}


// ==========================================
// CLICK BOOK SEAT AREA
// ==========================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        const bookingCard =
            document.querySelector(".booking-card");

        if (!bookingCard) return;

        bookingCard.addEventListener(
            "click",
            function () {

                if (
                    bookingCard.classList.contains(
                        "form-locked"
                    )
                ) {

                    if (window.innerWidth <= 700) {
                        scrollToJobs();
                    }

                    highlightAllJobs();
                }

            }
        );

    }
);


// ==========================================
// SCROLL TO AVAILABLE JOB SLOTS
// ==========================================

function scrollToJobs() {

    const jobsSection =
        document.getElementById("jobs");

    if (!jobsSection) return;

    const header =
        document.querySelector(".header");

    const headerHeight =
        header
            ? header.getBoundingClientRect().height
            : 62;

    const extraGap = 10;

    const targetTop =
        jobsSection.getBoundingClientRect().top +
        window.pageYOffset -
        headerHeight -
        extraGap;

    window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: "smooth"
    });
}


// ==========================================
// BOOKING FORM
// ==========================================

const bookingForm =
    document.getElementById("bookingForm");

let selectedJobId = null;

if (bookingForm) {

    bookingForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            // Prevent duplicate submissions from rapid/repeated clicks.
            if (bookingForm.dataset.submitting === "true") {
                return;
            }
            bookingForm.dataset.submitting = "true";

            const siteName =
                document.getElementById("siteName")
                    .value.trim();

            const place =
                document.getElementById("place")
                    .value.trim();

            const name =
                document.getElementById("name")
                    .value.trim();

            const height =
                document.getElementById("height")
                    .value.trim();

            const age =
                document.getElementById("age")
                    .value.trim();

            const phone =
                document.getElementById("phone")
                    .value.trim();

            if (
                !siteName ||
                !place ||
                !name ||
                !height ||
                !age ||
                !phone
            ) {

                alert(
                    "Please fill all required details."
                );

                bookingForm.dataset.submitting = "false";
                return;
            }

            if (selectedJobId === null) {

                alert(
                    "Please select a job first by clicking Book Seat."
                );

                bookingForm.dataset.submitting = "false";
                return;
            }


            // Always get latest jobs from Google Sheet
            await loadJobsFromGoogle();


            const selectedJob =
                jobs.find(
                    job =>
                        String(job.id) ===
                        String(selectedJobId)
                );


            if (!selectedJob) {

                alert(
                    "This job is no longer available."
                );

                displayJobs();

                bookingForm.dataset.submitting = "false";
                return;
            }


            const remainingSeats =
                Number(selectedJob.boys) || 0;


            if (remainingSeats <= 0) {

                alert(
                    "Sorry, no seats are available for this job."
                );

                displayJobs();

                bookingForm.dataset.submitting = "false";
                return;
            }


            const submitButton =
                bookingForm.querySelector(".submit-btn");


            if (!submitButton) {

                alert(
                    "Booking button not found."
                );

                bookingForm.dataset.submitting = "false";
                return;
            }


            const originalText =
                submitButton.textContent;


            submitButton.disabled = true;

            submitButton.textContent =
                "Submitting...";


            const bookingData = {

                action: "booking",

                siteName:
                    siteName,

                place:
                    place,

                name:
                    name,

                height:
                    height,

                age:
                    age,

                phone:
                    phone,

                jobId:
                    selectedJob.id,

                jobTitle:
                    selectedJob.title

            };


            try {

                await fetch(
                    GOOGLE_SCRIPT_URL,
                    {
                        method: "POST",

                        mode: "no-cors",

                        headers: {
                            "Content-Type":
                                "text/plain;charset=utf-8"
                        },

                        body:
                            JSON.stringify(
                                bookingData
                            )
                    }
                );


                // Keep this exact job marked as involved after successful booking.
                setInvolvedJob(selectedJob.id);

                // Update only local display temporarily.
                // Server-side job count should be handled
                // by Code.gs.
                selectedJob.boys =
                    String(
                        Math.max(
                            0,
                            remainingSeats - 1
                        )
                    );


                jobs =
                    jobs.map(
                        job =>
                            String(job.id) ===
                                String(selectedJobId)
                                ? selectedJob
                                : job
                    );


                displayJobs();


                alert(
                    "Booking submitted successfully!"
                );


                const successMessage =
                    document.getElementById(
                        "successMessage"
                    );


                if (successMessage) {

                    successMessage.textContent =
                        "Booking submitted successfully!";
                }


                bookingForm.reset();

                selectedJobId = null;


                const siteNameField =
                    document.getElementById(
                        "siteName"
                    );


                if (siteNameField) {

                    siteNameField.readOnly =
                        false;

                    siteNameField.removeAttribute(
                        "readonly"
                    );

                    siteNameField.removeAttribute(
                        "aria-readonly"
                    );

                    siteNameField.style.cursor =
                        "";

                    siteNameField.style.backgroundColor =
                        "";
                }


                setBookingLocked(true);


            } catch (error) {

                console.error(
                    "Google Sheet Error:",
                    error
                );


                alert(
                    "Something went wrong. Please try again."
                );

            }


            submitButton.disabled = false;

            submitButton.textContent =
                originalText;

            bookingForm.dataset.submitting = "false";

        }
    );

}


// ==========================================
// SCROLL TO BOOKING
// ==========================================

function scrollToBooking() {

    const booking =
        document.getElementById("booking");

    if (booking) {

        booking.scrollIntoView({

            behavior: "smooth",

            block: "start"

        });

    }

}


// ==========================================
// MOBILE MENU
// ==========================================

function toggleMenu() {

    const nav =
        document.getElementById("nav");

    if (nav) {

        nav.classList.toggle("show");

    }

}


// ==========================================
// SELECT JOB
// ==========================================

async function selectJob(jobId) {

    // Get latest jobs from server
    await loadJobsFromGoogle();


    const job =
        jobs.find(
            item =>
                String(item.id) ===
                String(jobId)
        );


    if (!job) {

        alert(
            "Job not found."
        );

        return;
    }


    const remainingSeats =
        Number(job.boys) || 0;


    if (remainingSeats <= 0) {

        alert(
            "Sorry, no seats are available for this job."
        );

        displayJobs();

        return;
    }


    selectedJobId =
        job.id;


    // Unlock form
    setBookingLocked(false);


    const siteName =
        document.getElementById("siteName");


    if (siteName) {

        siteName.value =
            job.title;

        siteName.readOnly =
            true;

        siteName.setAttribute(
            "readonly",
            "readonly"
        );

        siteName.setAttribute(
            "aria-readonly",
            "true"
        );

        siteName.style.cursor =
            "not-allowed";

        siteName.style.backgroundColor =
            "#f1f3f4";
    }


    scrollToBooking();

}


// ==========================================
// ADMIN PASSWORD
// ==========================================

const ADMIN_PASSWORD = "5423f7fe";


/* ==========================================
   ADMIN PASSWORD LOGIN
   ========================================== */

let adminClickCount = 0;

function openAdmin(event) {

    if (event) event.preventDefault();

    // Admin opens only after 3 clicks.
    adminClickCount++;

    if (adminClickCount < 5) {
        return;
    }

    // Reset the counter after the third click.
    adminClickCount = 0;

    const existing =
        document.getElementById(
            "adminPasswordModal"
        );


    if (existing) {

        existing.classList.add("show");

        const input =
            document.getElementById(
                "adminPasswordInput"
            );

        if (input) {

            input.value = "";

            input.focus();

        }

        return;
    }


    const modal =
        document.createElement("div");


    modal.id =
        "adminPasswordModal";


    modal.className =
        "admin-password-modal show";


    modal.innerHTML = `

        <div
            class="admin-password-box"
            role="dialog"
            aria-modal="true"
            aria-labelledby="adminPasswordTitle"
        >

            <button
                type="button"
                class="admin-password-close"
                aria-label="Close"
            >
                ×
            </button>

            <div class="admin-password-icon">
                🔒
            </div>

            <h3 id="adminPasswordTitle">
                Admin Login
            </h3>

            <p>
                Enter the admin password to continue.
            </p>

            <form id="adminPasswordForm">

                <label class="admin-password-field">

                    <span>
                        Password
                    </span>

                    <input
                        id="adminPasswordInput"
                        type="password"
                        autocomplete="current-password"
                        placeholder="Enter password"
                        required
                    >

                </label>

                <p
                    id="adminPasswordError"
                    class="admin-password-error"
                ></p>

                <button
                    type="submit"
                    class="admin-password-submit"
                >
                    Continue
                </button>

            </form>

        </div>

    `;


    document.body.appendChild(modal);


    const form =
        document.getElementById(
            "adminPasswordForm"
        );


    const input =
        document.getElementById(
            "adminPasswordInput"
        );


    const error =
        document.getElementById(
            "adminPasswordError"
        );


    const close =
        modal.querySelector(
            ".admin-password-close"
        );


    const closeModal = () => {

        modal.classList.remove("show");

        setTimeout(
            () => modal.remove(),
            180
        );

    };


    close.addEventListener(
        "click",
        closeModal
    );


    modal.addEventListener(
        "click",
        function (e) {

            if (e.target === modal) {
                closeModal();
            }

        }
    );


    document.addEventListener(
        "keydown",
        function escHandler(e) {

            if (
                e.key === "Escape" &&
                document.getElementById(
                    "adminPasswordModal"
                )
            ) {

                closeModal();

                document.removeEventListener(
                    "keydown",
                    escHandler
                );

            }

        }
    );


    form.addEventListener(
        "submit",
        function (e) {

            e.preventDefault();


            if (
                input.value ===
                ADMIN_PASSWORD
            ) {

                sessionStorage.setItem(
                    "adminAuthenticated",
                    "true"
                );

                window.location.href =
                    "admin.html";

                return;
            }


            error.textContent =
                "Incorrect password.";

            input.value = "";

            input.focus();

        }
    );


    setTimeout(
        () => input.focus(),
        50
    );

}


// ==========================================
// DEFAULT JOBS
// ==========================================

const defaultJobs = [

    {
        id: 1,
        title: "Wedding Catering - Palakkad",
        location: "Palakkad, Kerala",
        locationLink: "",
        date: "20 May 2026",
        boys: "10",
        meal: "Lunch",
        dressCode: "Black Pant, White Shirt",
        price: "450",
        image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=500&q=80"
    },

    {
        id: 2,
        title: "Corporate Event - Thrissur",
        location: "Thrissur, Kerala",
        locationLink: "",
        date: "22 May 2026",
        boys: "8",
        meal: "Lunch",
        dressCode: "Black Pant, White Shirt",
        price: "450",
        image: "https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=500&q=80"
    },

    {
        id: 3,
        title: "Birthday Party - Kochi",
        location: "Kochi, Kerala",
        locationLink: "",
        date: "25 May 2026",
        boys: "6",
        meal: "Dinner",
        dressCode: "Black Pant, White Shirt",
        price: "500",
        image: "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=500&q=80"
    }

];


// ==========================================
// DATE DISPLAY FORMAT
// ==========================================
function formatDisplayDate(value) {
    const raw = String(value ?? "").trim();
    if (!raw) return "";

    if (/^\d{1,2}[\/-]\d{1,2}[\/-]\d{4}$/.test(raw)) return raw;

    const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:T|$)/);
    if (iso) {
        const [, year, month, day] = iso;
        return `${day} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(month) - 1]} ${year}`;
    }

    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    }

    return raw;
}

// ==========================================
// JOB DATA
// ==========================================

let jobs = [];

// Jobs successfully booked by this browser/user.
// The green "You are involved" status stays until the job is removed.
const INVOLVED_JOBS_KEY = "catermate_involved_jobs";

function getInvolvedJobIds() {
    try {
        const saved = JSON.parse(localStorage.getItem(INVOLVED_JOBS_KEY) || "[]");
        return Array.isArray(saved) ? saved.map(String) : [];
    } catch (error) {
        return [];
    }
}

function setInvolvedJob(jobId) {
    const ids = getInvolvedJobIds();
    const id = String(jobId);
    if (!ids.includes(id)) {
        ids.push(id);
        localStorage.setItem(INVOLVED_JOBS_KEY, JSON.stringify(ids));
    }
}

function isInvolvedJob(jobId) {
    return getInvolvedJobIds().includes(String(jobId));
}

function cleanupInvolvedJobs() {
    const validIds = new Set(jobs.map(job => String(job.id)));
    const ids = getInvolvedJobIds().filter(id => validIds.has(id));
    localStorage.setItem(INVOLVED_JOBS_KEY, JSON.stringify(ids));
}


// ==========================================
// LOAD JOBS FROM GOOGLE SHEET
// ==========================================

async function loadJobsFromGoogle() {
    try {
        // 1. FAST FRONTEND CACHING: Display immediately if available
        const cachedJobsStr = localStorage.getItem("elaria_jobs_cache");
        const cacheTimestamp = localStorage.getItem("elaria_jobs_timestamp");
        
        // If we have cached jobs and they are less than 2 minutes old, use them immediately
        if (cachedJobsStr && cacheTimestamp && (Date.now() - parseInt(cacheTimestamp) < 120000)) {
            try {
                const parsedCache = JSON.parse(cachedJobsStr);
                processJobsData(parsedCache);
                
                // Fetch in background to update cache without blocking UI
                fetchJobsInBackground();
                return true;
            } catch (e) {
                console.error("Cache parsing error", e);
            }
        }
        
        // 2. FETCH FROM NETWORK (if no cache or expired)
        const success = await fetchJobsInBackground();
        return success;

    } catch (error) {
        console.error("Could not load jobs from Google Sheet:", error);
    }
    return false;
}

// Helper to fetch, process, and cache
async function fetchJobsInBackground() {
    try {
        const response = await fetch(
            GOOGLE_SCRIPT_URL + "?action=getJobs&t=" + Date.now(),
            {
                method: "GET",
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (data && data.status === "success" && Array.isArray(data.jobs)) {
            // Update localStorage
            localStorage.setItem("elaria_jobs_cache", JSON.stringify(data));
            localStorage.setItem("elaria_jobs_timestamp", Date.now().toString());
            
            processJobsData(data);
            return true;
        }
        console.warn("Google Sheet returned no jobs.");
    } catch (error) {
        console.error("Background fetch failed:", error);
    }
    return false;
}

// Helper to map and display data
function processJobsData(data) {
    jobs = data.jobs.map(job => ({
        id: job.id,
        title: job.title || job.siteName || "",
        location: job.location || job.place || "",
        locationLink: job.locationLink || "",
        date: formatDisplayDate(job.date),
        boys: String(Math.max(0, Number(job.boys) || 0)),
        meal: job.meal || "",
        dressCode: job.dressCode || "",
        price: String(job.price || 0),
        image: job.image || ""
    }));

    cleanupInvolvedJobs();
    displayJobs();
}


// ==========================================
// SAVE JOBS
// ==========================================
// No localStorage for shared jobs.
// Google Sheet is the main database.

function saveJobs() {

    console.warn(
        "saveJobs() is disabled for shared jobs. Use Google Sheet API."
    );

    return false;

}


// ==========================================
// DISPLAY JOBS
// ==========================================

function displayJobs() {

    const jobList =
        document.getElementById(
            "jobList"
        );


    if (!jobList) return;


    jobList.innerHTML =
        "";


    jobs.forEach(
        job => {

            let locationButton =
                "";


            if (
                job.locationLink &&
                job.locationLink.trim() !== ""
            ) {

                locationButton = `

                    <a
                        href="${job.locationLink}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="location-btn"
                    >

                        <i class="ri-map-pin-line"></i>

                        View Location

                    </a>

                `;

            }


            const remainingSeats =
                Number(job.boys) || 0;


            const isFull =
                remainingSeats <= 0;


            const involved = isInvolvedJob(job.id);

            const bookButton = `
                <div class="job-actions">
                    ${isFull
                    ? `
                                <button type="button" disabled class="seat-full-btn">
                                    Seats Full
                                </button>
                            `
                    : `
                                <button type="button" onclick="selectJob('${job.id}')">
                                    Book Seat
                                </button>
                            `
                }
                    ${involved
                    ? `
                                <div class="involved-badge" aria-label="You are involved">
                                    <i class="ri-checkbox-circle-fill"></i>
                                    You are involved
                                </div>
                            `
                    : ""
                }
                </div>
            `;


            jobList.innerHTML += `

                <article class="job-card">

                    <img
                        src="${job.image || ""}"
                        alt="${job.title}"
                    >

                    <div class="job-info">

                        <h3>
                            ${job.title}
                        </h3>

                        <div class="job-meta">

                            <span>
                                ⌖ ${job.location}
                            </span>

                            <span>
                                ▣ ${job.date}
                            </span>

                            <span class="${isFull
                    ? "boys-full"
                    : ""
                }">

                                ♙
                                ${remainingSeats}
                                Boys Needed

                            </span>

                        </div>

                        <p>

                            ${job.meal}

                            &nbsp; • &nbsp;

                            Dress Code:

                            ${job.dressCode}

                        </p>

                        ${locationButton}

                    </div>

                    <div class="job-pay">

                        <strong>
                            ₹${job.price}
                        </strong>

                        / Day

                        ${bookButton}

                    </div>

                </article>

            `;

        }
    );

}


// ==========================================
// VIEW ALL JOBS
// ==========================================

function showAllJobs(event) {

    event.preventDefault();

    alert(
        "More catering jobs will be available soon."
    );

}


// ==========================================
// START JOB SYSTEM
// ==========================================

document.addEventListener(
    "DOMContentLoaded",
    async function () {

        setBookingLocked(true);

        // IMPORTANT:
        // Load latest jobs from Google Sheet
        await loadJobsFromGoogle();

    }
);


// ==========================================
// AUTO REFRESH
// ==========================================
// Refresh jobs from Google Sheet every 30 seconds
// without refreshing the whole webpage.

setInterval(
    async function () {

        await loadJobsFromGoogle();

    },
    120000
);
/* =========================================================
   CATERMATE HERO AUTOMATIC IMAGE SLIDER
   ========================================================= */
(function () {
    const hero = document.querySelector(".hero");
    const heroImage = document.querySelector(".hero-image");

    if (!hero || !heroImage) return;

    const heroImages = [
        "image-2.png",
        "image-6.png",
        "chef_buffet.png",
        "image-3.png",
        "image-4.png",
        "image-5.png"
    ];

    let currentIndex = 0;
    let currentSlide = document.createElement("div");

    currentSlide.className = `hero-slide hero-slide-${currentIndex} current`;
    currentSlide.style.backgroundImage =
        `url("${heroImages[currentIndex]}")`;

    heroImage.appendChild(currentSlide);

    // Preload all images for smoother transitions.
    heroImages.slice(1).forEach(src => {
        const img = new Image();
        img.src = src;
    });

    function changeHeroImage() {
        const nextIndex =
            (currentIndex + 1) % heroImages.length;

        const nextSlide = document.createElement("div");
        nextSlide.className = `hero-slide hero-slide-${nextIndex} next`;
        nextSlide.style.backgroundImage =
            `url("${heroImages[nextIndex]}")`;

        heroImage.appendChild(nextSlide);

        // Force initial transform before starting animation.
        nextSlide.offsetWidth;

        nextSlide.classList.remove("next");
        nextSlide.classList.add("slide-in");

        setTimeout(() => {
            currentSlide.remove();

            nextSlide.classList.remove("slide-in");
            nextSlide.classList.add("current");

            currentSlide = nextSlide;
            currentIndex = nextIndex;
        }, 1200);
    }

    // Change every 5 seconds.
    setInterval(changeHeroImage, 5000);
})();
