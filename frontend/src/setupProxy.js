const { createProxyMiddleware } = require("http-proxy-middleware");

console.log("✅ setupProxy loaded");

module.exports = function (app) {
  app.use(
    createProxyMiddleware({
      target: "http://localhost:5000",
      changeOrigin: true,
      ws: true,
      pathFilter: [
        "/api",
        "/socket.io",
      ],
    })
  );
};