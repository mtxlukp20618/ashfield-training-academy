
/* ==========================================
   ASHFIELD STAFF TRAINING ACADEMY
   Main Website Application
========================================== */

const SUPABASE_URL = "https://hbojxfqhlagdpcooxzeb.supabase.co";
const SUPABASE_KEY = "sb_publishable_0tAOZEjdUi14QMlJnLfrJA_UYqNwNvt";

const library = document.createElement("script");
library.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

library.onload = initialiseAcademy;
library.onerror = () => alert("Could not load the academy login service.");

document.head.appendChild(library);

function initialiseAcademy() {
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  const main = document.querySelector("main");
  const topbar = document.querySelector(".topbar");
  const footer = document.querySelector("footer");
  const loginButton = document.getElementById("loginButton");
  const loginPanel = document.querySelector(".login-panel");

  function showLoginMessage(text, error = false) {
    let message = document.getElementById("loginMessage");

    if (!message) {
      message = document.createElement("p");
      message.id = "loginMessage";
      loginPanel.appendChild(message);
    }

    message.textContent = text;
    message.style.color = error ? "#b42318" : "#176b43";
  }

  function createElement(tag, text, className) {
    const element = document.createElement(tag);

    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;

    return element;
  }

  function escapeRole(role) {
    return String(role || "staff").replaceAll("_", " ");
  }

  async function getProfile(user) {
    const { data, error } = await db
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (error || !data) {
      throw new Error("Your staff profile could not be loaded.");
    }

    return data;
  }

  /* ==========================================
     APPLICATION DASHBOARD
  ========================================== */

  async function openAcademy(user, role) {
    const isManager = ["owner", "executive_headteacher"].includes(role);

    topbar.style.display = "none";
    footer.style.display = "none";

    const app = createElement("div", undefined, "academy-app");
    app.id = "academyDashboard";

    app.innerHTML = `
      <aside class="app-sidebar">
        <div class="sidebar-brand">
          <div class="brand-icon">A</div>
          <div>
            ASHFIELD
            <small>STAFF TRAINING ACADEMY</small>
          </div>
        </div>

        <div class="sidebar-label">MAIN MENU</div>

        <nav class="app-navigation">
          <button class="nav-item active" data-page="dashboard">▦ Dashboard</button>
          <button class="nav-item" data-page="courses">▤ Training courses</button>
          <button class="nav-item" data-page="staff">♙ Staff management</button>
          <button class="nav-item" data-page="assessments">✓ Assessments</button>
          <button class="nav-item" data-page="certificates">★ Certificates</button>
        </nav>

        <div class="sidebar-label">ACCOUNT</div>
        <button class="nav-item" data-page="settings">⚙ Settings</button>

        <div class="sidebar-user">
          <strong></strong>
          <small></small>
          <button id="academyLogout">Sign out</button>
        </div>
      </aside>

      <section class="app-main">
        <header class="app-topbar">
          <div>
            <strong id="pageTitle">Dashboard</strong>
            <small>ASHFIELD STAFF TRAINING ACADEMY</small>
          </div>
          <span class="user-pill"></span>
        </header>

        <div class="app-content" id="appContent"></div>
      </section>

      <div class="academy-modal" id="academyModal">
        <div class="modal-panel">
          <button class="modal-close" id="closeModal" aria-label="Close">×</button>
          <div id="modalContent"></div>
        </div>
      </div>
    `;

    main.replaceChildren(app);

    app.querySelector(".sidebar-user strong").textContent =
      role.replaceAll("_", " ").toUpperCase();

    app.querySelector(".sidebar-user small").textContent = user.email;
    app.querySelector(".user-pill").textContent = escapeRole(role);

    const content = app.querySelector("#appContent");
    const modal = app.querySelector("#academyModal");
    const modalContent = app.querySelector("#modalContent");

    const pageNames = {
      dashboard: "Dashboard",
      courses: "Training courses",
      staff: "Staff management",
      assessments: "Assessments",
      certificates: "Certificates",
      settings: "Academy settings"
    };

    function closeModal() {
      modal.classList.remove("open");
      modalContent.replaceChildren();
    }

    function openModal(contentHTML) {
      modalContent.innerHTML = contentHTML;
      modal.classList.add("open");
    }

    app.querySelector("#closeModal").addEventListener("click", closeModal);

    modal.addEventListener("click", event => {
      if (event.target === modal) closeModal();
    });

    app.querySelector("#academyLogout").addEventListener("click", async () => {
      const { error } = await db.auth.signOut();

      if (error) {
        alert("Could not sign out. Please try again.");
        return;
      }

      location.reload();
    });

    /* ==========================================
       COURSE DATABASE
    ========================================== */

    async function getCourses() {
      const { data, error } = await db
        .from("courses")
        .select("id,title,description,status,created_at")
        .order("created_at", { ascending: false });

      if (error) throw error;

      return data || [];
    }

    function createCourseCard(course) {
      const card = createElement("article", undefined, "app-course-card");

      card.appendChild(createElement("h3", course.title));
      card.appendChild(
        createElement("p", course.description || "No description provided.")
      );

      card.appendChild(
        createElement("span", course.status.toUpperCase(), "course-status")
      );

      if (isManager) {
        const actions = createElement("div", undefined, "course-controls");

        const publishButton = createElement(
          "button",
          course.status === "published" ? "Unpublish" : "Publish",
          "secondary-button"
        );

        publishButton.addEventListener("click", async () => {
          publishButton.disabled = true;

          const newStatus =
            course.status === "published" ? "draft" : "published";

          const { error } = await db
            .from("courses")
            .update({ status: newStatus })
            .eq("id", course.id);

          if (error) {
            alert("Unable to update course: " + error.message);
            publishButton.disabled = false;
            return;
          }

          await showPage("courses");
        });

        const deleteButton = createElement(
          "button",
          "Delete",
          "delete-button"
        );

        deleteButton.addEventListener("click", async () => {
          if (!confirm("Are you sure you want to delete this course?")) return;

          const { error } = await db
            .from("courses")
            .delete()
            .eq("id", course.id);

          if (error) {
            alert("Unable to delete course: " + error.message);
            return;
          }

          await showPage("courses");
        });

        actions.append(publishButton, deleteButton);
        card.appendChild(actions);
      }

      return card;
    }

    /* ==========================================
       CREATE COURSE POPUP
    ========================================== */

    function createCoursePopup() {
      openModal(`
        <span class="eyebrow">COURSE MANAGEMENT</span>
        <h2>Create a training course</h2>
        <p>Set up a new course for Ashfield staff.</p>

        <form id="courseForm" class="modal-form">
          <label>Course title</label>
          <input name="title" required maxlength="120"
            placeholder="e.g. Safeguarding Awareness">

          <label>Course description</label>
          <textarea name="description" required
            placeholder="Describe what staff will learn..."></textarea>

          <div class="modal-actions">
            <button type="button" class="secondary-button" id="cancelCourse">
              Cancel
            </button>
            <button type="submit" class="primary-button">
              Create course
            </button>
          </div>
        </form>
      `);

      modalContent.querySelector("#cancelCourse")
        .addEventListener("click", closeModal);

      modalContent.querySelector("#courseForm")
        .addEventListener("submit", async event => {
          event.preventDefault();

          const form = event.currentTarget;
          const button = form.querySelector('[type="submit"]');

          button.disabled = true;
          button.textContent = "Creating...";

          const { error } = await db.from("courses").insert({
            title: form.elements.title.value.trim(),
            description: form.elements.description.value.trim(),
            status: "draft",
            created_by: user.id
          });

          if (error) {
            alert("Could not create course: " + error.message);
            button.disabled = false;
            button.textContent = "Create course";
            return;
          }

          closeModal();
          await showPage("courses");
        });
    }

    /* ==========================================
       PAGE NAVIGATION
    ========================================== */

    async function showPage(page) {
      content.replaceChildren();

      app.querySelectorAll(".nav-item[data-page]").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
      });

      app.querySelector("#pageTitle").textContent =
        pageNames[page] || "Dashboard";

      if (page === "dashboard") {
        content.innerHTML = `
          <div class="welcome-heading">
            <span class="eyebrow">YOUR ACADEMY OVERVIEW</span>
            <h1>Welcome to Ashfield.</h1>
            <p>Manage staff learning and development from one place.</p>
          </div>

          <div class="overview-grid">
            <div class="overview-card">
              <span>TRAINING COURSES</span>
              <strong id="totalCourses">—</strong>
            </div>
            <div class="overview-card">
              <span>PUBLISHED COURSES</span>
              <strong id="publishedCourses">—</strong>
            </div>
            <div class="overview-card">
              <span>YOUR ROLE</span>
              <strong>Owner</strong>
            </div>
          </div>

          <div class="page-panel">
            <h2>Quick actions</h2>
            <div class="quick-actions">
              ${isManager ? '<button class="primary-button" id="quickCreate">+ Create a course</button>' : ""}
              <button class="secondary-button" id="quickView">View courses</button>
            </div>
          </div>

          <div class="page-panel">
            <h2>Recent courses</h2>
            <div id="recentCourses" class="app-course-grid"></div>
          </div>
        `;

        if (isManager) {
          content.querySelector("#quickCreate")
            .addEventListener("click", createCoursePopup);
        }

        content.querySelector("#quickView")
          .addEventListener("click", () => showPage("courses"));

        try {
          const courses = await getCourses();

          content.querySelector("#totalCourses").textContent = courses.length;

          content.querySelector("#publishedCourses").textContent =
            courses.filter(course => course.status === "published").length;

          const recent = content.querySelector("#recentCourses");

          if (!courses.length) {
            recent.textContent = "You haven't created any courses yet.";
          } else {
            courses.slice(0, 3).forEach(course => {
              recent.appendChild(createCourseCard(course));
            });
          }
        } catch (error) {
          content.querySelector("#recentCourses").textContent =
            "Could not load courses. Please refresh the page.";
        }

        return;
      }

      if (page === "courses") {
        content.innerHTML = `
          <div class="page-heading">
            <div>
              <span class="eyebrow">LEARNING AND DEVELOPMENT</span>
              <h1>Training courses</h1>
              <p>View and manage academy training.</p>
            </div>
            ${isManager ? '<button class="primary-button" id="createCourse">+ Create course</button>' : ""}
          </div>

          <div id="allCourses" class="app-course-grid"></div>
        `;

        if (isManager) {
          content.querySelector("#createCourse")
            .addEventListener("click", createCoursePopup);
        }

        const list = content.querySelector("#allCourses");

        try {
          const courses = await getCourses();

          if (!courses.length) {
            list.textContent = "No training courses have been created yet.";
          } else {
            courses.forEach(course => {
              list.appendChild(createCourseCard(course));
            });
          }
        } catch (error) {
          list.textContent = "Could not load courses: " + error.message;
        }

        return;
      }

      const pages = {
        staff: {
          heading: "Staff management",
          description: "Manage academy staff accounts and permissions.",
          detail: "Staff account creation and role management will be built here."
        },
        assessments: {
          heading: "Assessments",
          description: "Manage quizzes and staff knowledge checks.",
          detail: "Quiz creation, questions and pass marks will be built here."
        },
        certificates: {
          heading: "Certificates",
          description: "View completed training and certificates.",
          detail: "Certificate issuing and completion records will be built here."
        },
        settings: {
          heading: "Academy settings",
          description: "Manage your training academy.",
          detail: "Academy settings will be built here."
        }
      };

      const selected = pages[page];

      content.innerHTML = `
        <div class="page-heading">
          <div>
            <span class="eyebrow">ASHFIELD STAFF TRAINING ACADEMY</span>
            <h1>${selected.heading}</h1>
            <p>${selected.description}</p>
          </div>
        </div>

        <div class="page-panel">
          <h2>${selected.heading}</h2>
          <p>${selected.detail}</p>
        </div>
      `;
    }

    app.querySelectorAll(".nav-item[data-page]").forEach(button => {
      button.addEventListener("click", () => {
        showPage(button.dataset.page);
      });
    });

    await showPage("dashboard");
  }

  /* ==========================================
     LOGIN
  ========================================== */

  async function signIn(email, password, button) {
    button.disabled = true;
    button.textContent = "Signing in...";

    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      showLoginMessage("Incorrect email or password. Please try again.", true);
      button.disabled = false;
      button.textContent = "Sign in securely";
      return;
    }

    try {
      const profile = await getProfile(data.user);
      await openAcademy(data.user, profile.role);
    } catch (error) {
      showLoginMessage(error.message, true);
      button.disabled = false;
      button.textContent = "Sign in securely";
    }
  }

  loginButton.addEventListener("click", () => {
    if (document.getElementById("staffLoginForm")) return;

    const form = createElement("form");
    form.id = "staffLoginForm";
    form.className = "modal-form";

    const emailLabel = createElement("label", "Staff email address");
    const email = createElement("input");
    email.type = "email";
    email.required = true;
    email.autocomplete = "username";

    const passwordLabel = createElement("label", "Password");
    const password = createElement("input");
    password.type = "password";
    password.required = true;
    password.autocomplete = "current-password";

    const submit = createElement(
      "button",
      "Sign in securely",
      "primary-button"
    );
    submit.type = "submit";

    form.append(emailLabel, email, passwordLabel, password, submit);

    loginPanel.insertBefore(form, loginButton);
    loginButton.style.display = "none";

    form.addEventListener("submit", event => {
      event.preventDefault();
      signIn(email.value, password.value, submit);
    });
  });

  /* ==========================================
     RESTORE EXISTING LOGIN SESSION
  ========================================== */

  db.auth.getSession().then(async ({ data, error }) => {
    if (error || !data.session) return;

    try {
      const profile = await getProfile(data.session.user);
      await openAcademy(data.session.user, profile.role);
    } catch (error) {
      showLoginMessage(error.message, true);
    }
  });
}
