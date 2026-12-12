// Route governor API calls through the same-origin Vercel proxy so the bearer
// token stays server-side. Only the public governor origin is rewritten;
// localhost development keeps calling the governor directly.
const PUBLIC_GOVERNOR = "https://webhooks.vibestribe.rocks";

const originalFetch = window.fetch.bind(window);

window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  if (typeof input === "string" && input.startsWith(PUBLIC_GOVERNOR)) {
    const path = input.slice(PUBLIC_GOVERNOR.length);
    return originalFetch("/api/governor?path=" + encodeURIComponent(path), init);
  }
  return originalFetch(input as RequestInfo, init);
}) as typeof window.fetch;
