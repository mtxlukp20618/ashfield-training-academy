

const SUPABASE_URL = "https://hbojxfqhlagdpcooxzeb.supabase.co";
const SUPABASE_KEY = "sb_publishable_0tAOZEjdUi14QMlJnLfrJA_UYqNwNvt";

const library = document.createElement("script");
library.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

library.onload = startAcademy;
library.onerror = () => alert("The academy login service could not load.");

document.head.appendChild(library);

function startAcademy() {
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  const loginButton = document.getElementById("loginButton");
  const loginPanel = document.querySelector(".login-panel");

  function message(text, error = false) {
    let output = document.getElementById("loginMessage");
    if (!output) {
      output = document.createElement("p");
      output.id = "loginMessage";
      loginPanel.appendChild(output);
    }
    output.textContent = text;
    output.style.color = error ? "#b42318" : "#176b43";
  }

  function make(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  async function showDashboard(user, role) {
    document.querySelector(".login-section").style.display = "none";

    let dashboard = document.getElementById("academyDashboard");

    if (!dashboard) {
      dashboard = make("section", undefined, "academy-dashboard");
      dashboard.id = "academyDashboard";
      document.querySelector("main").appendChild(dashboard);
    }

    dashboard.replaceChildren();

    const heading = make("div", undefined, "dashboard-heading");
    heading.append(
      make("span", "ASHFIELD STAFF TRAINING ACADEMY", "eyebrow"),
      make("h2", "Academy Dashboard"),
      make("p", "Welcome, " + user.email),
      make("span", "Your role: " + role, "role-label")
    );

    const logout = make("button", "Sign out", "secondary-button");
    logout.type = "button";
    logout.addEventListener("click", async () => {
      await db.auth.signOut();
      location.reload();
    });

    heading.appendChild(logout);
    dashboard.appendChild(heading);

    const manager = ["owner", "executive_headteacher"].includes(role);

    const courseArea = make("div", undefined, "dashboard-content");
    courseArea.appendChild(make("h3", "Training courses"));

    if (manager) {
      const form = make("form", undefined, "course-form");
      form.appendChild(make("h3", "Create a new course"));

      const titleLabel = make("label", "Course title");
      const titleInput = make("input");
      titleInput.type = "text";
      titleInput.required = true;
      titleInput.placeholder = "e.g. Safeguarding Awareness";

      const descriptionLabel = make("label", "Course description");
      const descriptionInput = make("textarea");
      descriptionInput.required = true;
      descriptionInput.placeholder = "Describe what staff will learn...";

      const submit = make("button", "Create course", "primary-button");
      submit.type = "submit";

      form.append(
        titleLabel, titleInput,
        descriptionLabel, descriptionInput,
        submit
      );

      form.addEventListener("submit", async event => {
        event.preventDefault();
        submit.disabled = true;
        submit.textContent = "Creating...";

        const { error } = await db.from("courses").insert({
          title: titleInput.value.trim(),
          description: descriptionInput.value.trim(),
          created_by: user.id,
          status: "draft"
        });

        submit.disabled = false;
        submit.textContent = "Create course";

        if (error) {
          alert("Could not create course: " + error.message);
          return;
        }

        titleInput.value = "";
        descriptionInput.value = "";
        await loadCourses();
      });

      courseArea.appendChild(form);
    }

    const courseList = make("div", undefined, "course-list");
    courseList.id = "courseList";
    courseArea.appendChild(courseList);
    dashboard.appendChild(courseArea);

    async function loadCourses() {
      courseList.replaceChildren(make("p", "Loading courses..."));

      const { data, error } = await db
        .from("courses")
        .select("id,title,description,status,created_at")
        .order("created_at", { ascending: false });

      courseList.replaceChildren();

      if (error) {
        courseList.appendChild(
          make("p", "Unable to load courses: " + error.message)
        );
        return;
      }

      if (!data || data.length === 0) {
        courseList.appendChild(
          make("p", "No courses yet. Create your first training course above.")
        );
        return;
      }

      data.forEach(course => {
        const card = make("article", undefined, "course-card");
        const details = make("div");

        details.append(
          make("h4", course.title),
          make("p", course.description || "No description provided."),
          make("span", course.status.toUpperCase(), "course-status")
        );

        card.appendChild(details);

        if (manager) {
          const controls = make("div", undefined, "course-controls");

          const toggle = make(
            "button",
            course.status === "published" ? "Unpublish" : "Publish",
            "secondary-button"
          );

          toggle.addEventListener("click", async () => {
            toggle.disabled = true;

            const newStatus =
              course.status === "published" ? "draft" : "published";

            const { error } = await db
              .from("courses")
              .update({ status: newStatus })
              .eq("id", course.id);

            if (error) {
              alert("Could not update course: " + error.message);
            }

            await loadCourses();
          });

          const remove = make("button", "Delete", "delete-button");

          remove.addEventListener("click", async () => {
            if (!confirm("Delete this course? This cannot be undone.")) return;

            const { error } = await db
              .from("courses")
              .delete()
              .eq("id", course.id);

            if (error) {
              alert("Could not delete course: " + error.message);
            }

            await loadCourses();
          });

          controls.append(toggle, remove);
          card.appendChild(controls);
        }

        courseList.appendChild(card);
      });
    }

    await loadCourses();
    dashboard.scrollIntoView({ behavior: "smooth" });
  }

  async function signIn(email, password, form, submit) {
    submit.disabled = true;
    submit.textContent = "Signing in...";

    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      message("Sign-in failed. Check your details and try again.", true);
      submit.disabled = false;
      submit.textContent = "Sign in securely";
      return;
    }

    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      message("Your staff profile could not be loaded.", true);
      submit.disabled = false;
      submit.textContent = "Sign in securely";
      return;
    }

    await showDashboard(data.user, profile.role);
  }

  loginButton.addEventListener("click", () => {
    if (document.getElementById("staffLoginForm")) return;

    const form = make("form");
    form.id = "staffLoginForm";

    const emailLabel = make("label", "Staff email address");
    const email = make("input");
    email.type = "email";
    email.required = true;
    email.autocomplete = "username";

    const passwordLabel = make("label", "Password");
    const password = make("input");
    password.type = "password";
    password.required = true;
    password.autocomplete = "current-password";

    const submit = make("button", "Sign in securely", "primary-button");
    submit.type = "submit";

    form.append(emailLabel, email, passwordLabel, password, submit);
    loginPanel.insertBefore(form, loginButton);
    loginButton.style.display = "none";

    form.addEventListener("submit", event => {
      event.preventDefault();
      signIn(email.value, password.value, form, submit);
    });
  });

  db.auth.getSession().then(async ({ data }) => {
    if (!data.session) return;

    const user = data.session.user;
    const { data: profile, error } = await db
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (!error && profile) {
      await showDashboard(user, profile.role);
    }
  });
}
