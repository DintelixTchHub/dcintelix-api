import { logger } from "../utils/logger";
import { publishDueBlogs } from "./blogs.service";

const pollIntervalMs = 30_000;
let schedulerTimer: NodeJS.Timeout | undefined;
let isPublishing = false;

const publishDueArticles = async (): Promise<void> => {
  if (isPublishing) return;
  isPublishing = true;
  try {
    const count = await publishDueBlogs();
    if (count > 0) logger.info(`Automatically published ${count} scheduled blog(s)`);
  } catch (error) {
    logger.error("Scheduled blog publishing failed; it will retry on the next poll", error);
  } finally {
    isPublishing = false;
  }
};

export const startBlogScheduler = (): void => {
  if (schedulerTimer) return;
  void publishDueArticles();
  schedulerTimer = setInterval(() => {
    void publishDueArticles();
  }, pollIntervalMs);
};
