import http from "http";
import app from "./app";
import { config } from "./config/env";
import { testDatabaseConnection } from "./lib/db";
import { logger } from "./utils/logger";
import { startBlogScheduler } from "./blogs/blogScheduler";

const server = http.createServer(app);

const startServer = async () => {
  try {
    await testDatabaseConnection();
    
    server.listen(config.port, () => {
      logger.info(`🚀 Server running on port ${config.port}`);
      logger.info(`Environment: ${config.nodeEnv}`);
      startBlogScheduler();
    });
  } catch (error) {
    logger.error("❌ Failed to start server - database connection error:", error);
    process.exit(1);
  }
};

startServer();

// Graceful shutdown
process.on("SIGTERM", () => {
  logger.info("SIGTERM received, shutting down gracefully");
  server.close(() => {
    logger.info("Server closed");
    process.exit(0);
  });
});
