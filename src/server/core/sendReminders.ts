import { reddit, redis, ScheduledJob, scheduler, settings } from "@devvit/web/server";
import { addSeconds, subSeconds } from "date-fns";
import pluralize from "pluralize";
import json2md from "json2md";
import { AppSetting, formatDateForLogs, SchedulerJob } from ".";
import { CronExpressionParser } from "cron-parser";
import { SendReminderJobData } from "../tasks/sendReminderJob";

const REMINDER_QUEUE = "reminderQueue";
const REMINDER_USERNAMES = "reminderUsernames";
const REMINDER_CRON_KEY = "reminderCron";

export async function getReminderQueueSize (): Promise<number> {
    return redis.zCard(REMINDER_QUEUE);
}

export async function queueReminder (conversationId: string, username: string | undefined, reminderDate: Date) {
    await redis.zAdd(REMINDER_QUEUE, { member: conversationId, score: reminderDate.getTime() });
    if (username) {
        await redis.hSet(REMINDER_USERNAMES, { [conversationId]: username });
    }

    await queueAdhocTask();
}

export async function cancelReminder (conversationId: string): Promise<boolean> {
    const recordsRemoved = await redis.zRem(REMINDER_QUEUE, [conversationId]);
    await redis.hDel(REMINDER_USERNAMES, [conversationId]);
    return recordsRemoved > 0;
}

export async function getConversationReminderDate (conversationId: string): Promise<Date | undefined> {
    const score = await redis.zScore(REMINDER_QUEUE, conversationId);
    if (score) {
        return new Date(score);
    }
}

export async function setReminderCron (cron: string) {
    await redis.set(REMINDER_CRON_KEY, cron);
}

async function getReminderCron (): Promise<string | undefined> {
    return redis.get(REMINDER_CRON_KEY);
}

export async function queueAdhocTask () {
    const reminderQueue = await redis.zRange(REMINDER_QUEUE, 0, 0);
    const firstReminder = reminderQueue.shift();
    if (!firstReminder) {
        console.log("Queue Adhoc Job: No reminders to send");
        return;
    }

    let nextReminderDue = addSeconds(new Date(firstReminder.score), 5);
    if (nextReminderDue < new Date()) {
        nextReminderDue = new Date();
    }

    const reminderCron = await getReminderCron();
    if (reminderCron) {
        const nextScheduledJob = CronExpressionParser.parse(reminderCron).next().toDate();

        if (nextReminderDue > subSeconds(nextScheduledJob, 30)) {
            console.log(`Queue Adhoc Job: Next scheduled run (${formatDateForLogs(nextScheduledJob)}) is due too soon before the next reminder (${formatDateForLogs(nextReminderDue)})`);
            return;
        }
    }

    // Check for any existing adhoc jobs
    const currentJobs = await scheduler.listJobs();
    const adhocJobs = currentJobs.filter(job => job.name === SchedulerJob.SendReminderJob as string && job.data?.type === "adhoc") as ScheduledJob[];
    const cronJobs = currentJobs.filter(job => job.name === SchedulerJob.SendReminderJob as string && job.data?.type !== "adhoc") as ScheduledJob[];

    console.log(`Queue Adhoc Job: Found ${adhocJobs.length} existing adhoc ${pluralize("job", adhocJobs.length)} and ${cronJobs.length} cron ${pluralize("job", cronJobs.length)}`);

    if (adhocJobs.length > 0) {
        console.warn(`Queue Adhoc Job: Found ${adhocJobs.length} existing adhoc ${pluralize("job", adhocJobs.length)}, cancelling all to avoid duplicates`);
        await Promise.all(adhocJobs.map(job => scheduler.cancelJob(job.id)));
    }

    await scheduler.runJob<SendReminderJobData>({
        name: SchedulerJob.SendReminderJob,
        runAt: nextReminderDue,
        data: { type: "adhoc", jobGuid: crypto.randomUUID() },
    });

    console.log(`Queue Adhoc Job: Job scheduled for ${formatDateForLogs(nextReminderDue)}`);
}

export async function sendReminders (type?: "adhoc" | "cron") {
    const remindersDue = await redis.zRange(REMINDER_QUEUE, 0, new Date().getTime(), { by: "score" });
    console.log(`Send Reminders: ${remindersDue.length} ${pluralize("reminder", remindersDue.length)} due, job type: ${type}`);

    for (const reminder of remindersDue) {
        const conversationId = reminder.member;
        const username = await redis.hGet(REMINDER_USERNAMES, conversationId);

        let sendReminder = true;
        const sendForDeadAccounts = await settings.get<boolean>(AppSetting.SendRemindersForSuspendedAccounts);
        if (!sendForDeadAccounts) {
            const conversation = await reddit.modMail.getConversation({ conversationId });
            const participant = conversation.conversation?.participant?.name;
            if (participant === "[deleted]") {
                sendReminder = false;
            } else if (participant) {
                try {
                    const user = await reddit.getUserByUsername(participant);
                    sendReminder = user !== undefined;
                } catch {
                    sendReminder = false;
                }
            }
        }

        if (sendReminder) {
            let message: json2md.DataObject;
            if (username) {
                message = { p: `/u/${username} asked to be reminded about this modmail thread at this time.` };
            } else {
                message = { p: `Someone asked to be reminded about this modmail thread at this time.` };
            }

            try {
                await reddit.modMail.reply({
                    conversationId,
                    body: json2md(message),
                    isInternal: true,
                });
                console.log(`Send Reminders: Reminder sent for conversation ${conversationId}`);
            } catch (error) {
                console.error(`Send Reminders: Failed to send reminder for conversation ${conversationId}`, error);
            }
        } else {
            console.log(`Send Reminders: Skipping reminder for conversation ${conversationId} due to deleted/suspended/shadowbanned account`);
        }

        await redis.zRem(REMINDER_QUEUE, [conversationId]);
        await redis.hDel(REMINDER_USERNAMES, [conversationId]);
    }

    await queueAdhocTask();
}
