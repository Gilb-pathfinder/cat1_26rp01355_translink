import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src")
    }
  },
  server: {
    host: true,
    port: 5173
  },
  build: {
    outDir: "./pocketbase/pb_public",
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          ui: ["@radix-ui/react-dialog", "@radix-ui/react-dropdown-menu", "@radix-ui/react-select", "@radix-ui/react-popover"],
          charts: ["apexcharts", "react-apexcharts", "recharts"],
          forms: ["react-hook-form", "zod", "@hookform/resolvers"],
          utils: ["lodash", "dayjs", "axios", "qs"],
          pdf: ["jspdf", "html2canvas", "xlsx"]
        }
      }
    }
  }
});
