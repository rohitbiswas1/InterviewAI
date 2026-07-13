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
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});