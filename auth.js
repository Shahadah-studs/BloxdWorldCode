
const CLERK_PUBLISHABLE_KEY = "pk_live_Y2xlcmsuYmxveGR3b3JsZGNvZGUudmVyY2VsLmFwcCQ";
const CLERK_FRONTEND_API = 'https://bloxdworldcode.vercel.app/__clerk';



function loadScriptTag(attrs) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        Object.entries(attrs).forEach(([key, val]) => {
            script.setAttribute(key, val);
        });
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

window.addEventListener('load', async () => {
    const authContainer = document.getElementById('clerk-auth-box');
    if (!authContainer) return;

    try {
        await Promise.all([
            loadScriptTag({
                crossorigin: 'anonymous',
                src: CLERK_FRONTEND_API + '/npm/@clerk/ui@1/dist/ui.browser.js',
                type: 'text/javascript'
            }),
            loadScriptTag({
                crossorigin: 'anonymous',
                'data-clerk-publishable-key': CLERK_PUBLISHABLE_KEY,
                src: CLERK_FRONTEND_API + '/npm/@clerk/clerk-js@6/dist/clerk.browser.js',
                type: 'text/javascript'
            })
        ]);

        await window.Clerk.load({
            ui: { ClerkUI: window.__internal_ClerkUICtor }
        });

        if (window.Clerk.user) {
            authContainer.innerHTML = '<div id="clerk-user-button"></div>';
            window.Clerk.mountUserButton(document.getElementById('clerk-user-button'), {
                afterSignOutUrl: window.location.href
            });
        } else {
            const signInBtn = document.createElement('button');
            signInBtn.className = 'sf-auth-btn';
            signInBtn.innerHTML = '<svg viewBox="0 0 24 24" style="width:22px; height:22px; fill:currentColor; margin-bottom:5px;"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg><span style="font-size:0.72rem; font-weight:600;">Sign In</span>';
            signInBtn.onclick = () => window.Clerk.openSignIn();
            authContainer.appendChild(signInBtn);
        }
    } catch (err) {
        console.error('Clerk initialization failed:', err);
    }
});
