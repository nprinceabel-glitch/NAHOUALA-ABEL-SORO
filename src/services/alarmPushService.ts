// Service completely neutralized: all alarms have been removed permanently.
class AlarmPushService {
  async init(): Promise<void> {}
  async subscribeToPush(): Promise<{ success: boolean; message: string }> {
    return { success: false, message: 'Les alarmes ont été retirées.' };
  }
  async syncAlarmsToServer(): Promise<void> {}
  async triggerClosedAppTest(_delaySeconds = 5): Promise<{ success: boolean; message: string }> {
    return { success: false, message: 'Les alarmes ont été retirées.' };
  }
  async stopAllAlarms(): Promise<void> {}
  async clearAllAlarmsOnServer(): Promise<void> {}
  isBackgroundAlarmReady(): boolean {
    return false;
  }
}

export const AlarmPush = new AlarmPushService();
