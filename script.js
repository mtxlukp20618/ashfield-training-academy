
/* =====================================================
   ASHFIELD STAFF TRAINING ACADEMY
   COMPLETE LOGIN AND DASHBOARD SCRIPT
===================================================== */

const SUPABASE_URL = "https://hbojxfqhlagdpcooxzeb.supabase.co";

// KEEP YOUR EXISTING SUPABASE PUBLISHABLE KEY HERE
const SUPABASE_KEY = "sb_publishable_0tAOZEjdUi14QMlJnLfrJA_UYqNwNvt";

let db = null;
let currentUser = null;
let currentRole = null;

const managerRoles = ["owner", "executive_headteacher"];

/* =====================================================
   LOAD SUPABASE
===================================================== */

function loadSupabase() {
  return new Promise((resolve, reject) => {
    if (window.supabase) {
      resolve();
      return;
    }

    const script = document.createElement("script");

    script.src =
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

    script.onload = resolve;

    script.onerror = () => {
      reject(new Error("Could not load Supabase."));
    };

    document.head.appendChild(script);
  });
}

/* =====================================================
   HTML SECURITY HELPER
===================================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

/* =====================================================
   STAFF LOGIN POPUP
===================================================== */

function showLogin() {
  // Prevent duplicate login windows.
  const existing = document.getElementById("academyLoginModal");

  if (existing) {
    existing.remove();
  }

  const modal = document.createElement("div");

  modal.id = "academyLoginModal";
  modal.className = "academy-modal open";

  modal.innerHTML = `
    <div class="academy-modal-box">

      <h2>Ashfield Staff Login</h2>

      <p class="academy-muted">
        Sign in using your staff account.
      </p>

      <form id="academyLoginForm">

        <label>Email address</label>

        <input
          id="academyEmail"
          type="email"
          placeholder="Your staff email"
          required
        >

        <label>Password</label>

        <input
          id="academyPassword"
          type="password"
          placeholder="Your password"
          required
        >

        <button
          class="academy-button"
          type="submit"
        >
          Sign in
        </button>

        <p
          id="academyLoginMessage"
          class="academy-message"
          aria-live="polite"
        ></p>

      </form>

      <button
        class="academy-button academy-secondary"
        id="closeLogin"
        type="button"
      >
        Cancel
      </button>

    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector("#closeLogin").addEventListener("click", () => {
    modal.remove();
  });

  modal.querySelector("#academyLoginForm").addEventListener(
    "submit",
    async event => {
      event.preventDefault();

      const message = modal.querySelector("#academyLoginMessage");
      const submitButton = modal.querySelector(
        'button[type="submit"]'
      );

      const email = modal.querySelector("#academyEmail").value.trim();
      const password = modal.querySelector("#academyPassword").value;

      message.textContent = "Signing in...";
      submitButton.disabled = true;

      try {
        const { error } = await db.auth.signInWithPassword({
          email,
          password
        });

        if (error) {
          message.textContent = error.message;
          submitButton.disabled = false;
          return;
        }

        modal.remove();

        await restoreSession();

      } catch (error) {
        message.textContent = error.message;
        submitButton.disabled = false;
      }
    }
  );
}

/* =====================================================
   GET STAFF PROFILE
===================================================== */

async function getProfile(user) {
  const { data, error } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("Your staff profile could not be found.");
  }

  return data;
}

/* =====================================================
   BUILD DASHBOARD
===================================================== */

function createDashboard() {
  const app = document.createElement("div");

  app.className = "academy-app";

  app.innerHTML = `
    <aside class="academy-sidebar">

      <div class="academy-brand">
        ASHFIELD
        <small>STAFF TRAINING ACADEMY</small>
      </div>

      <p class="academy-muted">MAIN MENU</p>

      <nav class="academy-nav">

        <button data-page="dashboard">
          ▦ Dashboard
        </button>

        <button data-page="courses">
          ▤ Training courses
        </button>

        <button data-page="staff">
          ♙ Staff management
        </button>

        <button data-page="assessments">
          ✓ Assessments
        </button>

        <button data-page="certificates">
          ★ Certificates
        </button>

      </nav>

      <p class="academy-muted">ACCOUNT</p>

      <nav class="academy-nav">
        <button data-page="settings">
          ⚙ Settings
        </button>
      </nav>

      <div style="margin-top:auto;padding-top:25px;">
        <strong id="academyRole"></strong>
        <br>
        <small id="academyEmail"></small>

        <br><br>

        <button
          class="academy-button academy-secondary"
          id="academyLogout"
        >
          Sign out
        </button>
      </div>

    </aside>

    <main class="academy-main">

      <header class="academy-topbar">
        <strong>Dashboard</strong>
        <span>ASHFIELD STAFF TRAINING ACADEMY</span>
      </header>

      <section
        class="academy-content"
        id="academyContent"
      >
        Loading dashboard...
      </section>

    </main>
  `;

  // Replace the public page with the dashboard.
  document.body.replaceChildren(app);

  app.querySelector("#academyRole").textContent =
    currentRole.replaceAll("_", " ").toUpperCase();

  app.querySelector("#academyEmail").textContent =
    currentUser.email;

  // Navigation.
  app.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
    });
  });

  // Logout.
  app.querySelector("#academyLogout").addEventListener(
    "click",
    async () => {
      const { error } = await db.auth.signOut();

      if (error) {
        alert(error.message);
        return;
      }

      location.reload();
    }
  );

  showPage("dashboard");
}

/* =====================================================
   DASHBOARD PAGES
===================================================== */

async function showPage(page) {
  const content = document.getElementById("academyContent");

  if (!content) return;

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  if (page === "dashboard") {
    content.innerHTML = `
      <p class="eyebrow">YOUR ACADEMY OVERVIEW</p>

      <h1>Welcome to Ashfield.</h1>

      <p class="academy-muted">
        Manage staff learning and development from one place.
      </p>

      <div class="academy-grid">

        <div class="academy-card">
          <h3>Training courses</h3>
          <div class="academy-number" id="courseCount">—</div>
          <p class="academy-muted">Total courses</p>
        </div>

        <div class="academy-card">
          <h3>Published courses</h3>
          <div class="academy-number" id="publishedCount">—</div>
          <p class="academy-muted">Available to staff</p>
        </div>

        <div class="academy-card">
          <h3>Your role</h3>
          <div class="academy-number" style="font-size:20px">
            ${escapeHTML(currentRole.replaceAll("_", " ").toUpperCase())}
          </div>
          <p class="academy-muted">Academy access</p>
        </div>

      </div>

      <h2>Quick actions</h2>

      ${
        managerRoles.includes(currentRole)
          ? `<button class="academy-button" id="quickCreate">
               + Create a course
             </button>`
          : ""
      }

      <button
        class="academy-button academy-secondary"
        id="quickCourses"
      >
        View courses
      </button>

      <h2>Recent courses</h2>

      <div id="recentCourses">
        Loading courses...
      </div>
    `;

    const createButton = content.querySelector("#quickCreate");

    if (createButton) {
      createButton.addEventListener("click", createCoursePopup);
    }

    content.querySelector("#quickCourses").addEventListener(
      "click",
      () => showPage("courses")
    );

    loadDashboardCourses();

    return;
  }

  if (page === "courses") {
    content.innerHTML = `
      <h1>Training courses</h1>

      <p class="academy-muted">
        Browse Ashfield staff training courses.
      </p>

      ${
        managerRoles.includes(currentRole)
          ? `<button class="academy-button" id="createCourse">
               + Create a course
             </button>`
          : ""
      }

      <div id="courseList">
        Loading courses...
      </div>
    `;

    const createButton = content.querySelector("#createCourse");

    if (createButton) {
      createButton.addEventListener("click", createCoursePopup);
    }

    loadCourses();

    return;
  }

  const pageNames = {
    staff: "Staff management",
    assessments: "Assessments",
    certificates: "Certificates",
    settings: "Settings"
  };

  content.innerHTML = `
    <h1>${pageNames[page] || "Academy"}</h1>

    <div class="academy-card">
      <h3>Coming soon</h3>
      <p>
        This section is ready for us to build next.
      </p>
    </div>
  `;
}

/* =====================================================
   LOAD DASHBOARD COURSES
===================================================== */

async function loadDashboardCourses() {
  const recent = document.getElementById("recentCourses");

  if (!recent) return;

  const { data, error } = await db
    .from("courses")
    .select("id,title,description,status,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    recent.textContent = "Unable to load courses: " + error.message;
    return;
  }

  const count = document.getElementById("courseCount");
  const published = document.getElementById("publishedCount");

  if (count) {
    count.textContent = data.length;
  }

  if (published) {
    published.textContent =
      data.filter(course => course.status === "published").length;
  }

  if (data.length === 0) {
    recent.innerHTML = `
      <div class="academy-card">
        You haven't created any courses yet.
      </div>
    `;
    return;
  }

  recent.innerHTML = "";

  data.slice(0, 5).forEach(course => {
    const card = document.createElement("div");

    card.className = "academy-course";

    card.innerHTML = `
      <h3>${escapeHTML(course.title)}</h3>
      <p>${escapeHTML(course.description || "No description provided.")}</p>
      <small>Status: ${escapeHTML(course.status || "draft")}</small>
    `;

    recent.appendChild(card);
  });
}

/* =====================================================
   LOAD ALL COURSES
===================================================== */

async function loadCourses() {
  const list = document.getElementById("courseList");

  if (!list) return;

  const { data, error } = await db
    .from("courses")
    .select("id,title,description,status,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Unable to load courses: " + error.message;
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = `
      <div class="academy-card">
        No training courses have been created yet.
      </div>
    `;
    return;
  }

  list.innerHTML = "";

  data.forEach(course => {
    const card = document.createElement("article");

    card.className = "academy-course";

    card.innerHTML = `
      <h3>${escapeHTML(course.title)}</h3>

      <p>
        ${escapeHTML(course.description || "No description provided.")}
      </p>

      <p class="academy-muted">
        Status: ${escapeHTML(course.status || "draft")}
      </p>
    `;

    list.appendChild(card);
  });
}

/* =====================================================
   CREATE COURSE POPUP
===================================================== */

function createCoursePopup() {
  if (!managerRoles.includes(currentRole)) {
    alert("You do not have permission to create courses.");
    return;
  }

  const modal = document.createElement("div");

  modal.className = "academy-modal open";

  modal.innerHTML = `
    <div class="academy-modal-box">

      <h2>Create a training course</h2>

      <p class="academy-muted">
        Set up a new course for Ashfield staff.
      </p>

      <form id="newCourseForm">

        <label>Course title</label>

        <input
          id="courseTitle"
          required
          placeholder="e.g. Safeguarding Awareness"
        >

        <label>Course description</label>

        <textarea
          id="courseDescription"
          rows="4"
          placeholder="Describe what staff will learn..."
        ></textarea>

        <button
          class="academy-button"
          type="submit"
        >
          Create course
        </button>

        <button
          class="academy-button academy-secondary"
          id="cancelCourse"
          type="button"
        >
          Cancel
        </button>

        <p
          id="courseMessage"
          class="academy-message"
        ></p>

      </form>

    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector("#cancelCourse").addEventListener(
    "click",
    () => modal.remove()
  );

  modal.querySelector("#newCourseForm").addEventListener(
    "submit",
    async event => {
      event.preventDefault();

      const message = modal.querySelector("#courseMessage");
      const button = modal.querySelector('button[type="submit"]');

      const title = modal.querySelector("#courseTitle").value.trim();

      const description = modal
        .querySelector("#courseDescription")
        .value.trim();

      if (!title) {
        message.textContent = "Please enter a course title.";
        return;
      }

      button.disabled = true;
      message.textContent = "Creating course...";

      const { error } = await db
        .from("courses")
        .insert({
          title,
          description,
          status: "draft",
          created_by: currentUser.id
        });

      if (error) {
        message.textContent = error.message;
        button.disabled = false;
        return;
      }

      modal.remove();

      showPage("courses");
    }
  );
}

/* =====================================================
   RESTORE EXISTING SESSION
===================================================== */

async function restoreSession() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    throw error;
  }

  const user = data.session?.user;

  if (!user) {
    return;
  }

  currentUser = user;

  const profile = await getProfile(user);

  currentRole = profile.role;

  createDashboard();
}

/* =====================================================
   INITIALISE ACADEMY
===================================================== */

async function initialiseAcademy() {
  if (
    !SUPABASE_KEY ||
    SUPABASE_KEY === "PASTE_YOUR_EXISTING_PUBLISHABLE_KEY_HERE"
  ) {
    console.error("Your Supabase Publishable key is missing.");
    return;
  }

  try {
    await loadSupabase();

    db = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );

    // CONNECT THE PUBLIC LOGIN BUTTON.
    const loginButton = document.getElementById("loginButton");

    if (loginButton) {
      loginButton.addEventListener("click", showLogin);
    }

    // RESTORE AN EXISTING LOGIN.
    await restoreSession();

  } catch (error) {
    console.error("Academy error:", error);
    alert("The academy could not load: " + error.message);
  }
}

initialiseAcademy();


  });
}
