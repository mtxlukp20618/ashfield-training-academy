
/* =====================================================
   ASHFIELD STAFF TRAINING ACADEMY
   DASHBOARD AND LOGIN SYSTEM
===================================================== */

const SUPABASE_URL = "https://hbojxfqhlagdpcooxzeb.supabase.co";

// Replace this with your existing Supabase Publishable key.
const SUPABASE_KEY = "sb_publishable_0tAOZEjdUi14QMlJnLfrJA_UYqNwNvt";

let db;
let currentUser;
let currentRole;
let currentPage = "dashboard";

const managerRoles = ["owner", "executive_headteacher"];

function loadSupabase() {
  return new Promise((resolve, reject) => {
    if (window.supabase) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

    script.onload = resolve;
    script.onerror = () => reject(new Error("Could not load Supabase."));

    document.head.appendChild(script);
  });
}

function addStyles() {
  const style = document.createElement("style");

  style.textContent = `
    * { box-sizing: border-box; }

    body {
      margin: 0;
      font-family: Arial, sans-serif;
      background: #f3f5f9;
      color: #17243a;
    }

    .academy-app {
      min-height: 100vh;
      display: flex;
    }

    .academy-sidebar {
      width: 250px;
      background: #14243c;
      color: white;
      padding: 25px 16px;
      flex-shrink: 0;
    }

    .academy-brand {
      font-size: 20px;
      font-weight: bold;
      margin-bottom: 35px;
      line-height: 1.5;
    }

    .academy-brand small {
      display: block;
      font-size: 10px;
      letter-spacing: 1px;
      color: #aebdd2;
    }

    .academy-nav button {
      width: 100%;
      border: 0;
      padding: 13px;
      margin: 4px 0;
      background: transparent;
      color: #dce5f1;
      text-align: left;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
    }

    .academy-nav button:hover,
    .academy-nav button.active {
      background: #294568;
      color: white;
    }

    .academy-main {
      flex: 1;
      min-width: 0;
    }

    .academy-topbar {
      background: white;
      padding: 20px 30px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e5e9f0;
      gap: 15px;
    }

    .academy-content {
      padding: 30px;
    }

    .academy-content h1 {
      margin-top: 0;
    }

    .academy-muted {
      color: #738198;
    }

    .academy-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 18px;
      margin-top: 25px;
    }

    .academy-card {
      background: white;
      padding: 22px;
      border-radius: 12px;
      border: 1px solid #e6eaf0;
      box-shadow: 0 3px 12px #17243a08;
    }

    .academy-card h3 {
      margin-top: 0;
    }

    .academy-number {
      font-size: 30px;
      font-weight: bold;
      margin: 12px 0;
      color: #245b9b;
    }

    .academy-button {
      background: #245b9b;
      color: white;
      border: 0;
      border-radius: 7px;
      padding: 11px 16px;
      cursor: pointer;
      font-weight: bold;
    }

    .academy-button:hover {
      background: #174577;
    }

    .academy-secondary {
      background: #e9eef5;
      color: #243b58;
    }

    .academy-course {
      background: white;
      padding: 18px;
      border-radius: 10px;
      margin: 12px 0;
      border: 1px solid #e5e9f0;
    }

    .academy-modal {
      display: none;
      position: fixed;
      inset: 0;
      background: #101d31a8;
      z-index: 9999;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .academy-modal.open {
      display: flex;
    }

    .academy-modal-box {
      background: white;
      width: 100%;
      max-width: 480px;
      padding: 28px;
      border-radius: 14px;
    }

    .academy-modal-box input,
    .academy-modal-box textarea {
      width: 100%;
      padding: 12px;
      border: 1px solid #ccd5e1;
      border-radius: 7px;
      margin: 8px 0 16px;
      font: inherit;
    }

    .academy-modal-box label {
      font-weight: bold;
      font-size: 13px;
    }

    .academy-message {
      color: #b42318;
      margin-top: 12px;
    }

    @media(max-width: 700px) {
      .academy-app { display: block; }
      .academy-sidebar { width: 100%; }
      .academy-nav { display: grid; grid-template-columns: 1fr 1fr; }
      .academy-content { padding: 18px; }
      .academy-topbar { padding: 16px; }
    }
  `;

  document.head.appendChild(style);
}

function showLogin() {
  const modal = document.createElement("div");
  modal.className = "academy-modal open";
  modal.innerHTML = `
    <div class="academy-modal-box">
      <h2>Ashfield Staff Login</h2>
      <p class="academy-muted">Sign in using your staff account.</p>

      <form id="academyLoginForm">
        <label>Email address</label>
        <input id="academyEmail" type="email" required placeholder="Your staff email">

        <label>Password</label>
        <input id="academyPassword" type="password" required placeholder="Your password">

        <button class="academy-button" type="submit">Sign in</button>
        <p id="academyLoginMessage" class="academy-message"></p>
      </form>

      <button class="academy-button academy-secondary" id="closeLogin" type="button">
        Cancel
      </button>
    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector("#closeLogin").onclick = () => modal.remove();

  modal.querySelector("#academyLoginForm").onsubmit = async (event) => {
    event.preventDefault();

    const message = modal.querySelector("#academyLoginMessage");
    message.textContent = "Signing in...";

    const email = modal.querySelector("#academyEmail").value;
    const password = modal.querySelector("#academyPassword").value;

    const { error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      message.textContent = error.message;
      return;
    }

    modal.remove();
    await restoreSession();
  };
}

async function getProfile(user) {
  const { data, error } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("Your staff profile could not be found.");

  return data;
}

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
        <button data-page="dashboard">▦ Dashboard</button>
        <button data-page="courses">▤ Training courses</button>
        <button data-page="staff">♙ Staff management</button>
        <button data-page="assessments">✓ Assessments</button>
        <button data-page="certificates">★ Certificates</button>
        <button data-page="settings">⚙ Settings</button>
      </nav>

      <br>
      <button class="academy-button academy-secondary" id="academyLogout">
        Sign out
      </button>
    </aside>

    <main class="academy-main">
      <header class="academy-topbar">
        <strong>Ashfield Staff Training Academy</strong>
        <span id="academyUser"></span>
      </header>

      <section class="academy-content" id="academyContent">
        Loading dashboard...
      </section>
    </main>
  `;

  document.body.replaceChildren(app);

  app.querySelector("#academyUser").textContent =
    currentUser.email + " · " + currentRole.replaceAll("_", " ");

  app.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
    });
  });

  app.querySelector("#academyLogout").addEventListener("click", async () => {
    const { error } = await db.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    location.reload();
  });

  showPage("dashboard");
}

async function showPage(page) {
  currentPage = page;

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const content = document.querySelector("#academyContent");

  if (page === "dashboard") {
    content.innerHTML = `
      <h1>Welcome to your dashboard</h1>
      <p class="academy-muted">Your Ashfield staff training overview.</p>

      <div class="academy-grid">
        <div class="academy-card">
          <h3>Training courses</h3>
          <div class="academy-number" id="courseCount">—</div>
          <p class="academy-muted">Available courses</p>
        </div>

        <div class="academy-card">
          <h3>Your role</h3>
          <div class="academy-number" style="font-size:20px">
            ${escapeHTML(currentRole.replaceAll("_", " ").toUpperCase())}
          </div>
          <p class="academy-muted">Academy access level</p>
        </div>

        <div class="academy-card">
          <h3>Learning hub</h3>
          <p>Access your staff training and learning materials.</p>
          <button class="academy-button" id="openCourses">View courses</button>
        </div>
      </div>
    `;

    content.querySelector("#openCourses").onclick = () => showPage("courses");
    loadCourseCount();
    return;
  }

  if (page === "courses") {
    content.innerHTML = `
      <h1>Training courses</h1>
      <p class="academy-muted">Browse available Ashfield staff training.</p>
      ${managerRoles.includes(currentRole)
        ? `<button class="academy-button" id="createCourse">+ Create course</button>`
        : ""}
      <div id="courseList">Loading courses...</div>
    `;

    const createButton = content.querySelector("#createCourse");
    if (createButton) createButton.onclick = createCoursePopup;

    loadCourses();
    return;
  }

  const titles = {
    staff: "Staff management",
    assessments: "Assessments",
    certificates: "Certificates",
    settings: "Settings"
  };

  content.innerHTML = `
    <h1>${titles[page]}</h1>
    <div class="academy-card">
      <p>This section is not set up yet.</p>
      <p class="academy-muted">We can build this section next.</p>
    </div>
  `;
}

async function loadCourseCount() {
  const { count, error } = await db
    .from("courses")
    .select("*", { count: "exact", head: true });

  const number = document.querySelector("#courseCount");

  if (number) {
    number.textContent = error ? "—" : count;
  }
}

async function loadCourses() {
  const list = document.querySelector("#courseList");

  const { data, error } = await db
    .from("courses")
    .select("id,title,description,status,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Unable to load courses: " + error.message;
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = `<div class="academy-card">No training courses have been created yet.</div>`;
    return;
  }

  list.innerHTML = "";

  data.forEach(course => {
    const card = document.createElement("article");
    card.className = "academy-course";

    card.innerHTML = `
      <h3>${escapeHTML(course.title)}</h3>
      <p>${escapeHTML(course.description || "No description provided.")}</p>
      <p class="academy-muted">Status: ${escapeHTML(course.status || "draft")}</p>
    `;

    list.appendChild(card);
  });
}

function createCoursePopup() {
  const modal = document.createElement("div");
  modal.className = "academy-modal open";

  modal.innerHTML = `
    <div class="academy-modal-box">
      <h2>Create a training course</h2>
      <p class="academy-muted">Set up a new course for Ashfield staff.</p>

      <form id="newCourseForm">
        <label>Course title</label>
        <input id="courseTitle" required placeholder="e.g. Safeguarding Awareness">

        <label>Course description</label>
        <textarea id="courseDescription" rows="4" placeholder="Describe what staff will learn..."></textarea>

        <button class="academy-button" type="submit">Create course</button>
        <button class="academy-button academy-secondary" id="cancelCourse" type="button">Cancel</button>
        <p id="courseMessage" class="academy-message"></p>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector("#cancelCourse").onclick = () => modal.remove();

  modal.querySelector("#newCourseForm").onsubmit = async event => {
    event.preventDefault();

    const message = modal.querySelector("#courseMessage");
    message.textContent = "Creating course...";

    const title = modal.querySelector("#courseTitle").value.trim();
    const description = modal.querySelector("#courseDescription").value.trim();

    const { error } = await db.from("courses").insert({
      title,
      description,
      status: "draft",
      created_by: currentUser.id
    });

    if (error) {
      message.textContent = error.message;
      return;
    }

    modal.remove();
    showPage("courses");
  };
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

async function restoreSession() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    alert(error.message);
    return;
  }

  const user = data.session?.user;

  if (!user) return;

  currentUser = user;

  try {
    const profile = await getProfile(user);
    currentRole = profile.role;
    createDashboard();
  } catch (error) {
    alert(error.message);
    await db.auth.signOut();
    location.reload();
  }
}

async function initialiseAcademy() {
  if (
    !SUPABASE_KEY ||
    SUPABASE_KEY === "PASTE_YOUR_EXISTING_PUBLISHABLE_KEY_HERE"
  ) {
    console.error("Add your existing Supabase Publishable key to script.js.");
    return;
  }

  addStyles();

  try {
    await loadSupabase();

    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    await restoreSession();

    const loginButton = document.querySelector("#loginButton");

    if (loginButton) {
      loginButton.addEventListener("click", showLogin);
    }
  } catch (error) {
    console.error(error);
    alert("The academy could not load: " + error.message);
  }
}

initialiseAcademy();

  });
}
