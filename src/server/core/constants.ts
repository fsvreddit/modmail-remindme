export enum AppSetting {
    SendRemindersForSuspendedAccounts = "sendRemindersForSuspendedAccounts",
    UpgradeNotifier = "upgradeNotifier",
}

export enum SchedulerJob {
    SendReminderJob = "sendReminderJob",
    UpgradeNotifier = "upgradeNotifier",
}

export enum Endpoint {
    SendReminderJob = "/internal/tasks/send-reminder-job",
    UpgradeNotifier = "/internal/tasks/upgrade-notifier",
    ModmailReceive = "/internal/triggers/modmail",
    AppInstall = "/internal/triggers/app-install",
    AppUpgrade = "/internal/triggers/app-upgrade",
}
