
const CLERK_PUBLISHABLE_KEY = "pk_live_Y2xlcmsuYmxveGR3b3JsZGNvZGUudmVyY2VsLmFwcCQ";


window.addEventListener("DOMContentLoaded", () => {
  const authMount = document.getElementById("auth-mount");

  // Load ClerkJS reliably from jsDelivr CDN (no Frontend API URL needed)
  const clerkScript = document.createElement("script");
  clerkScript.async = true;
  clerkScript.crossOrigin = "anonymous";
  clerkScript.setAttribute("data-clerk-publishable-key", CLERK_PUBLISHABLE_KEY);
  clerkScript.src = "https://jsdelivr.net";

  clerkScript.onload = async () => {
    try {
      await window.Clerk.load();

      const renderAuthUI = () => {
        if (window.Clerk.user) {
          authMount.innerHTML = "";
          window.Clerk.mountUserButton(authMount, {
            afterSignOutUrl: window.location.origin,
          });
        } else {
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
      window.Clerk.addListener(() => renderAuthUI());
    } catch (error) {
      console.error("Clerk load error:", error);
      authMount.innerText = "KEY ERROR";
    }
  };

  clerkScript.onerror = (e) => {
    console.error("Clerk script blocked or failed to download:", e);
    authMount.innerText = "CDN BLOCKED";
  };

  document.head.appendChild(clerkScript);
});
