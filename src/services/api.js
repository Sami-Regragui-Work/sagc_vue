import axios from "axios";

const api = axios.create({
    baseURL: process.env.VUE_APP_API_URL || "http://localhost:8000/api",
    headers: { Accept: "application/json" },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        // Expired/revoked token on a protected call: drop the stored session
        // and return to login. Login/register failures keep their own error
        // handling on the form instead of redirecting.
        const url = error.config?.url || "";
        const isAuthAttempt = url.includes("/login") || url.includes("/register");
        if (error.response?.status === 401 && !isAuthAttempt) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            if (window.location.pathname !== "/login") {
                window.location.assign("/login");
            }
        }
        return Promise.reject(error);
    }
);

export default api;
