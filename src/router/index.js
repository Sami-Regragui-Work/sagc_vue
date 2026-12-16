import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/store/auth";

const routes = [
    {
        path: "/",
        redirect: "/login",
    },
    {
        path: "/login",
        name: "login",
        component: () => import("@/views/auth/LoginView.vue"),
        meta: { guestOnly: true },
    },
    {
        path: "/register",
        name: "register",
        component: () => import("@/views/auth/RegisterView.vue"),
        meta: { guestOnly: true },
    },
    {
        path: "/me",
        name: "Profile",
        component: () => import("@/views/ProfileView.vue"),
        meta: { requiresAuth: true },
    },
    {
        path: "/:pathMatch(.*)*",
        name: "NotFound",
        component: () => import("@/views/NotFoundView.vue"),
    },
];

const router = createRouter({
    history: createWebHistory(process.env.BASE_URL),
    routes,
});

router.beforeEach((to) => {
    const authStore = useAuthStore();
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const userStr = params.get("user");
    const oauthError = params.get("error");

    // OAuth callback from the backend: ?token=...&user=... on success,
    // ?error=... on failure. Always strip these from the visible URL.
    if (token || oauthError) {
        window.history.replaceState({}, document.title, window.location.pathname);
        if (token) {
            let user = null;
            try {
                user = userStr ? JSON.parse(decodeURIComponent(userStr)) : null;
            } catch {
                user = null; // profile view refetches the user with the token
            }
            authStore.setAuthData(token, user);
            return "/me";
        }
        if (to.path !== "/login") {
            return { path: "/login", query: { error: oauthError } };
        }
        return true;
    }

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
        return "/login";
    }
    if (to.meta.guestOnly && authStore.isAuthenticated) {
        return "/me";
    }
    return true;
});

export default router;
