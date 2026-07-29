import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      manifest: {
        name: "NgaKhom",
        short_name: "NgaKhom",
        description: "Find work. Find workers. Same day.",
        theme_color: "#ea580c",
        background_color: "#fff7ed",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      workbox: {
        // Cache the app shell and this week's shift/timesheet/payment data so the app still
        // opens and shows something useful on poor or no connectivity.
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith("/jobs") || url.pathname.startsWith("/me/shifts") || url.pathname.startsWith("/me/payments"),
            handler: "NetworkFirst",
            options: {
              cacheName: "ngakhom-api-cache",
              networkTimeoutSeconds: 3,
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
  },
});
