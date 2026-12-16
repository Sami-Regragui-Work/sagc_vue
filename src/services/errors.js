// One place to turn an Axios error into a readable message:
// 422 validation errors, API message, network failure, or a fallback.
export function errorMessage(err, fallback = "Something went wrong") {
    const data = err?.response?.data;
    if (data?.errors) {
        const messages = Object.values(data.errors).flat().filter(Boolean);
        if (messages.length) return messages.join(", ");
    }
    if (data?.message) return data.message;
    if (!err?.response) return "Cannot reach the server. Check your connection and try again.";
    return fallback;
}

export const isUnauthorized = (err) => err?.response?.status === 401;
