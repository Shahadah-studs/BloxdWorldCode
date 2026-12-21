
const CLERK_PUBLISHABLE_KEY = "pk_live_Y2xlcmsuYmxveGR3b3JsZGNvZGUudmVyY2VsLmFwcCQ";
const CLERK_FRONTEND_API = "https://bloxdworldcode.vercel.app/__clerk"; 

window.addEventListener("DOMContentLoaded", () => {
  const authMount = document.getElementById("auth-mount");

  // Dynamically create and load the Clerk script tag
  const clerkScript = document.createElement("script");
  clerkScript.async = true;
  clerkScript.crossOrigin = "anonymous";
  clerkScript.setAttribute("data-clerk-publishable-key", CLERK_PUBLISHABLE_KEY);
  clerkScript.src = `https://${CLERK_FRONTEND_API}/npm/@clerk/clerk-js@latest/dist/clerk.browser.js`;

  clerkScript.onload = async () => {
    try {
      await window.Clerk.load();

      const renderAuthUI = () => {
        if (window.Clerk.user) {
          // User is signed in: show Clerk profile avatar
          authMount.innerHTML = "";
          window.Clerk.mountUserButton(authMount, {
            afterSignOutUrl: window.location.origin,
          });
        } else {
          // User is signed out: show neon Sign In button
          authMount.innerHTML = `
            <button id="bwc-signin-btn" style="
              background: transparent;
              border: none;
              color: #39ff14;
              font-family: monospace;
              font-size: 14px;
              font-weight: bold;
              cursor: pointer;
              letter-spacing: 1px;
              padding: 0;
              text-shadow: 0 0 6px rgba(57, 255, 20, 0.6);
            ">
              SIGN IN ▼
            </button>
          `;

          document
            .getElementById("bwc-signin-btn")
            .addEventListener("click", () => {
              window.Clerk.openSignIn();
            });
        }
      };

      renderAuthUI();

      // Automatically update button/avatar on sign-in or sign-out
      window.Clerk.addListener(() => {
        renderAuthUI();
      });
    } catch (error) {
      console.error("Clerk failed to load:", error);
      authMount.innerText = "AUTH OFFLINE";
    }
  };

  clerkScript.onerror = () => {
    authMount.innerText = "AUTH ERROR";
  };

  document.head.appendChild(clerkScript);
});
