const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());


app.get("/health", (req, res) => {
    res.json({
        service: "api-gateway",
        status: "healthy"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        service: "api-gateway",
        status: "healthy"
    });
});

// Auth Service
// Auth Service
app.use(
    "/api/auth",
    createProxyMiddleware({
        target: `http://${process.env.AUTH_SERVICE_HOST || "localhost"}:${process.env.AUTH_SERVICE_PORT || 8001}`,
        changeOrigin: true,
        pathRewrite: {
            "^/api/auth": ""
        },
        on: {
            proxyReq: (proxyReq, req) => {
                console.log("Forwarding Auth Request:", req.method, req.url);
            },
            error: (err, req, res) => {
                console.error("Auth Proxy Error:", err.message);
            }
        }
    })
);

// Task Service
app.use(
    "/api/tasks",
    createProxyMiddleware({
        target: `http://${process.env.TASK_SERVICE_HOST || "localhost"}:${process.env.TASK_SERVICE_PORT || 8002}`,
        changeOrigin: true,
        pathRewrite: (path) => {
            if (path === "/") {
                return "/tasks";
            }
            return `/tasks${path}`;
        },
        on: {
            proxyReq: (proxyReq, req) => {
                console.log(
                    "Forwarding Task Request:",
                    req.method,
                    proxyReq.path
                );
            },
            error: (err, req, res) => {
                console.error("Task Proxy Error:", err.message);
            }
        }
    })
);

app.use(express.json());

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
    console.log(`API Gateway running on port ${PORT}`);
});
