import { db, type ReadingAlarm } from '@/db/schema';
import { getAudioEngine } from '@/engines/audio/web-audio-engine';

export type AlarmRingCallback = (alarm: ReadingAlarm) => void;

export const DEFAULT_STARTER_ALARMS: ReadingAlarm[] = [
  {
    id: 'starter-morning-bible',
    label: 'Morning Bible & Faith Confession',
    timeOfDay: '06:30',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    enabled: true,
    actionType: 'read-bible',
    soundId: 'morning-chime',
    updatedAt: Date.now(),
    dirty: 0,
  },
  {
    id: 'starter-evening-audiobook',
    label: 'Evening Generals Audiobook Study',
    timeOfDay: '20:30',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    enabled: true,
    actionType: 'listen-book',
    soundId: 'singing-bowl',
    updatedAt: Date.now(),
    dirty: 0,
  },
];

export class AlarmEngine {
  private checkInterval: ReturnType<typeof setInterval> | null = null;
  private ringRepeatInterval: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<AlarmRingCallback>();
  private activeRingingAlarm: ReadingAlarm | null = null;

  public async ensureStarterAlarms(): Promise<ReadingAlarm[]> {
    const count = await db.alarms.count();
    if (count === 0) {
      await db.alarms.bulkPut(DEFAULT_STARTER_ALARMS);
      await this.syncAlarmsToNative();
      return DEFAULT_STARTER_ALARMS;
    }
    const all = await db.alarms.toArray();
    await this.syncAlarmsToNative();
    return all;
  }

  public async syncAlarmsToNative(): Promise<void> {
    if (typeof window === 'undefined') return;
    const bridge = (window as unknown as {
      MyBibleBuddyNative?: { syncAlarmsJson?: (json: string) => void };
    }).MyBibleBuddyNative;
    if (!bridge?.syncAlarmsJson) return;
    try {
      const alarms = await db.alarms.toArray();
      bridge.syncAlarmsJson(JSON.stringify(alarms));
    } catch {
      // Ignore native sync error
    }
  }

  public startScheduler(): void {
    void this.syncAlarmsToNative();
    if (this.checkInterval) return;
    void this.checkDueAlarms();
    this.checkInterval = setInterval(() => {
      void this.checkDueAlarms();
    }, 15_000);
  }

  public stopScheduler(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  public onAlarmRing(cb: AlarmRingCallback): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private async checkDueAlarms(): Promise<void> {
    try {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentTime = `${hh}:${mm}`;
      const currentDay = now.getDay();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}:${currentTime}`;

      const alarms = await db.alarms.toArray();
      for (const alarm of alarms) {
        if (alarm.deletedAt || !alarm.enabled) continue;
        if (alarm.timeOfDay !== currentTime) continue;
        if (!alarm.daysOfWeek.includes(currentDay)) continue;
        if (alarm.lastTriggeredDate === todayKey) continue;

        await db.alarms.update(alarm.id, {
          lastTriggeredDate: todayKey,
          updatedAt: Date.now(),
        });

        this.triggerAlarm(alarm);
      }
    } catch {
      // Ignore transient IndexedDB read errors
    }
  }

  public triggerAlarm(alarm: ReadingAlarm): void {
    this.activeRingingAlarm = alarm;

    // 1. Play chime via Web Audio API and repeat every 4 seconds until dismissed
    const audio = getAudioEngine();
    audio.playBell(alarm.soundId);
    if (this.ringRepeatInterval) clearInterval(this.ringRepeatInterval);
    let repeats = 0;
    this.ringRepeatInterval = setInterval(() => {
      repeats++;
      if (!this.activeRingingAlarm || repeats > 8) {
        this.dismissActiveAlarm();
        return;
      }
      audio.playBell(alarm.soundId);
    }, 4200);

    // 2. Trigger system / Service Worker Notification if permission granted
    void this.sendSystemNotification(alarm);

    // 3. Notify UI subscribers to open full-screen Alarm Modal
    for (const listener of this.listeners) {
      listener(alarm);
    }
  }

  public dismissActiveAlarm(): void {
    this.activeRingingAlarm = null;
    if (this.ringRepeatInterval) {
      clearInterval(this.ringRepeatInterval);
      this.ringRepeatInterval = null;
    }
  }

  public async requestNotificationPermission(): Promise<NotificationPermission> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'denied';
    }
    if (Notification.permission === 'granted') return 'granted';
    return Notification.requestPermission();
  }

  private async sendSystemNotification(alarm: ReadingAlarm): Promise<void> {
    if (typeof window === 'undefined') return;

    const nativeBridge = (window as unknown as {
      MyBibleBuddyNative?: {
        showAlarmNotification?: (id: string, label: string, actionType: string) => void;
      };
    }).MyBibleBuddyNative;
    if (nativeBridge?.showAlarmNotification) {
      try {
        nativeBridge.showAlarmNotification(alarm.id, alarm.label, alarm.actionType);
        return;
      } catch {
        // Fall through to Web Notification API
      }
    }

    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const bodyText =
      alarm.actionType === 'read-bible'
        ? 'Tap to open today’s Scripture reading & audio Bible.'
        : alarm.actionType === 'listen-book'
          ? 'Tap to resume listening to your ministry book.'
          : alarm.actionType === 'growth-track'
            ? 'Tap for today’s Spiritual Growth Track & Daily Confession.'
            : 'Tap to begin your quiet meditation session.';

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(`My Bible Buddy: ${alarm.label}`, {
          body: bodyText,
          icon: '/icons/icon-192.svg',
          badge: '/icons/icon-192.svg',
          tag: `selah-alarm-${alarm.id}`,
          requireInteraction: true,
        });
        return;
      }
    } catch {
      // Fall back to standard Notification constructor
    }

    try {
      new Notification(`My Bible Buddy: ${alarm.label}`, {
        body: bodyText,
        tag: `selah-alarm-${alarm.id}`,
      });
    } catch {
      // Ignore on browsers that require SW for notifications
    }
  }
}

let singletonAlarmEngine: AlarmEngine | null = null;

export function getAlarmEngine(): AlarmEngine {
  if (!singletonAlarmEngine) {
    singletonAlarmEngine = new AlarmEngine();
  }
  return singletonAlarmEngine;
}
