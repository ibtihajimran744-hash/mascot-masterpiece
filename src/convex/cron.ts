/**
 * Convex cron jobs for automatic school challenge lifecycle transitions.
 */

import { cronJobs } from "convex/server";
import { api } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "processSchoolChallenges",
  { minutes: 5 },
  api.schoolNetwork._processChallengeLifecycle,
);

export default crons;
