const path = require("path");
const { loadEnv } = require("vite");

module.exports = ({ mode }) => {
  const env = loadEnv(mode, path.resolve(__dirname, ".."), "");
  const backendPort = Number(env.PORT || 3000);
  const frontendPort = Number(env.VITE_PORT || 5173);

  return {
    root: __dirname,
    publicDir: path.join(__dirname, "public"),
    server: {
      host: "127.0.0.1",
      port: frontendPort,
      strictPort: true,
      proxy: {
        "/api": {
          target: `http://127.0.0.1:${backendPort}`,
          changeOrigin: true
        }
      }
    },
    build: {
      outDir: path.join(__dirname, "..", "backend", "public"),
      emptyOutDir: true
    }
  };
};
