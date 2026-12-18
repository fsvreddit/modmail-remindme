import { scheduler } from "@devvit/web/server";
import { AppSetting, SchedulerJob } from "./constants";
import { SendReminderJobData } from "../tasks";
import { UpgradeNotifierData } from "@fsvreddit/fsv-devvit-web-helpers";
import { setReminderCron } from "./sendReminders";

export async function handleAppInstallorUpgrade () {
    const allowedJobs = Object.values(SchedulerJob) as string[];

    const cancellableJobs = await scheduler.listJobs()
        .then(jobs => jobs.filter(job => "cron" in job || !allowedJobs.includes(job.name)));

    await Promise.all(cancellableJobs.map(job => scheduler.cancelJob(job.id)));

    let randomMinute = Math.floor(Math.random() * 60);
    let randomHour = Math.floor(Math.random() * 24);

    const reminderCron = `${randomMinute} ${randomHour} * * *`;

    await scheduler.runJob<SendReminderJobData>({
        name: SchedulerJob.SendReminderJob,
        cron: reminderCron,
        data: {
            type: "cron",
        },
    });

    await setReminderCron(reminderCron);

    randomMinute = Math.floor(Math.random() * 60);
    randomHour = Math.floor(Math.random() * 24);

    await scheduler.runJob<UpgradeNotifierData>({
        name: SchedulerJob.UpgradeNotifier,
        cron: `${randomMinute} ${randomHour} * * *`,
        data: {
            appFriendlyName: "Modmail RemindMe!",
            settingName: AppSetting.UpgradeNotifier,
        },
    });
}
