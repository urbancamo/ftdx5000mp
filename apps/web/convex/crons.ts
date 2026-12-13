// Scheduled jobs.
import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Read what is new in the groups.io group. Does nothing on a deployment without GROUPSIO_API_KEY.
crons.daily("groups.io sync", { hourUTC: 4, minuteUTC: 17 }, internal.groupsio.sync, {});

export default crons;
