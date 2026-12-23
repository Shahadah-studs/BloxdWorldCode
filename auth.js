window.addEventListener("load", async () => {
  try {
    const clerk = window.Clerk;
    if (!clerk) {
      console.error("Clerk failed to load. Check your /__clerk rewrite in vercel.json.");
      return;
    }

    await clerk.load();

    const signedOutDiv = document.getElementById("clerk-signed-out");
    const signedInDiv = document.getElementById("clerk-signed-in");
    const signInBtn = document.getElementById("bwc-signin-btn");
    const userButtonDiv = document.getElementById("clerk-user-button");

    if (clerk.user) {
      signedOutDiv.style.display = "none";
      signedInDiv.style.display = "flex";
      clerk.mountUserButton(userButtonDiv);
    } else {
      signedOutDiv.style.display = "block";
      signedInDiv.style.display = "none";
      signInBtn.addEventListener("click", () => {
        clerk.openSignIn();
      });
    }
  } catch (err) {
    console.error("Clerk initialization error:", err);
  }
});
