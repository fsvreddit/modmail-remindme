import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { Endpoint, SchedulerJob } from "../core";
import { sendReminderJob } from "./sendReminderJob.js";
import { handleUpgradeNotifier } from "@fsvreddit/fsv-devvit-web-helpers";

export type { SendReminderJobData } from "./sendReminderJob.js";

export const taskRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Task,
        jobName: SchedulerJob.SendReminderJob,
        path: Endpoint.SendReminderJob,
        handler: sendReminderJob,
    },
    {
        type: DevvitRouteType.Task,
        jobName: SchedulerJob.UpgradeNotifier,
        path: Endpoint.UpgradeNotifier,
        handler: handleUpgradeNotifier,
    },
];
