import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const chandraTarget =
    env.VITE_CHANDRA_API_URL?.trim() ||
    env.VITE_VOICE_API_URL?.trim() ||
    "";
  const proxy = chandraTarget
    ? {
        "/dialout": chandraTarget,
        "/api": chandraTarget,
        "/health": chandraTarget,
      }
    : undefined;

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      ...(proxy ? { proxy } : {}),
    },
  };
});