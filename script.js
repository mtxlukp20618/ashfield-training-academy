
const SUPABASE_URL = "https://hbojxfqhlagdpcooxzeb.supabase.co";

// Paste your Supabase Publishable key between the quotation marks.
const SUPABASE_KEY = "sb_publishable_0tAOZEjdUi14QMlJnLfrJA_UYqNwNvt";

const loginButton = document.getElementById("loginButton");
const loginPanel = document.querySelector(".login-panel");

function showMessage(message, isError = false) {
  let output = document.getElementById("loginMessage");
  output.textContent = message;
  output.style.color = isError ? "#b42318" : "#176b43";
}

const library = document.createElement("script");
library.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

library.onload = () => {
  const client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );

  loginButton.addEventListener("click", () => {
    if (document.getElementById("staffLoginForm")) return;

    const form = document.createElement("form");
    form.id = "staffLoginForm";

    form.innerHTML = `
      <label for="staffEmail">Staff email address</label>
      <input id="staffEmail" type="email" required autocomplete="username">

      <label for="staffPassword">Password</label>
      <input id="staffPassword" type="password" required autocomplete="current-password">

      <button class="primary-button" type="submit">
        Sign in securely
      </button>
    `;

    loginPanel.insertBefore(form, loginButton);
    loginButton.style.display = "none";

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = document.getElementById("staffEmail").value;
      const password = document.getElementById("staffPassword").value;

      const submitButton = form.querySelector("button");
      submitButton.disabled = true;
      submitButton.textContent = "Signing in...";

      const { data, error } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        showMessage("Sign-in failed. Check your details and try again.", true);
        submitButton.disabled = false;
        submitButton.textContent = "Sign in securely";
        return;
      }

      const { data: profile, error: profileError } = await client
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError || !profile) {
        showMessage("Your account is signed in, but its staff profile needs setting up.", true);
        return;
      }

      showMessage("Welcome! Your account is signed in. Your role is: " + profile.role);
    });
  });
};

library.onerror = () => {
  showMessage("The login service could not load. Please refresh the page.", true);
};

document.head.appendChild(library);
