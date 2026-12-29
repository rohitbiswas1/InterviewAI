import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// NOTE: viteSingleFile was removed — it inlines all assets into one HTML file,
// which breaks the pdfjs-dist web worker that ResumeUpload loads via ?url import.
// The worker must remain as a separate file so the browser can spawn it correctly.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // On Vercel, the AI backend is the same-origin serverless function at
  // /api/ai/generate, so default the frontend API base to /api unless
  // VITE_API_BASE_URL is explicitly set. Local dev keeps using
  // VITE_API_BASE_URL / http://localhost:5000/api (Express backend).
  ...(process.env.VERCEL && !process.env.VITE_API_BASE_URL
    ? { define: { "import.meta.env.VITE_API_BASE_URL": JSON.stringify("/api") } }
    : {}),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
