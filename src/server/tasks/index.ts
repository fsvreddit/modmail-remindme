import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { Endpoint, SchedulerJob } from "../core";
import { sendReminderJob } from "./sendReminderJob.js";

export type { SendReminderJobData } from "./sendReminderJob.js";

export const taskRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Task,
        jobName: SchedulerJob.SendReminderJob,
        path: Endpoint.SendReminderJob,
        handler: sendReminderJob,
    },
];
