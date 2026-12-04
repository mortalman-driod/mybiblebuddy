'use client';

import React, { useEffect, useState } from 'react';
import {
  Bell,
  Plus,
  Trash2,
  CalendarCheck,
  Volume2,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { db, type ReadingAlarm } from '@/db/schema';
import { getAlarmEngine } from '@/engines/alarms/alarm-engine';
import { generateAlarmIcsContent } from '@/engines/alarms/ics-generator';
import { getAudioEngine, type BellPreset } from '@/engines/audio/web-audio-engine';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function AlarmsPage() {
  const [alarms, setAlarms] = useState<ReadingAlarm[]>([]);
  const [notifPerm, setNotifPerm] = useState<string>('default');

  // New alarm form state
  const [label, setLabel] = useState('Midday Word & Audiobook Study');
  const [timeOfDay, setTimeOfDay] = useState('13:00');
  const [actionType, setActionType] =
    useState<ReadingAlarm['actionType']>('listen-book');
  const [soundId, setSoundId] = useState<BellPreset>('morning-chime');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  const loadAlarms = async () => {
    const engine = getAlarmEngine();
    await engine.ensureStarterAlarms();
    const list = await db.alarms.toArray();
    setAlarms(list.filter((a) => !a.deletedAt));
  };

  useEffect(() => {
    void loadAlarms();
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPerm(Notification.permission);
    }
  }, []);

  const handleRequestPerm = async () => {
    const res = await getAlarmEngine().requestNotificationPermission();
    setNotifPerm(res);
  };

  const handleCreateAlarm = async (e: React.FormEvent) => {
    e.preventDefault();
    const newAlarm: ReadingAlarm = {
      id: `alarm-${Date.now()}`,
      label: label.trim() || 'Daily Bible & Book Study',
      timeOfDay,
      daysOfWeek: daysOfWeek.length > 0 ? daysOfWeek : [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      actionType,
      soundId,
      updatedAt: Date.now(),
      dirty: 1,
    };
    await db.alarms.put(newAlarm);
    await getAlarmEngine().syncAlarmsToNative();
    await loadAlarms();
  };

  const handleToggleAlarm = async (alarm: ReadingAlarm) => {
    await db.alarms.update(alarm.id, {
      enabled: !alarm.enabled,
      updatedAt: Date.now(),
      dirty: 1,
    });
    await getAlarmEngine().syncAlarmsToNative();
    await loadAlarms();
  };

  const handleDeleteAlarm = async (id: string) => {
    await db.alarms.delete(id);
    await getAlarmEngine().syncAlarmsToNative();
    await loadAlarms();
  };

  const handleExportIcsToPhone = () => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://selah-pwa.vercel.app';
    const ics = generateAlarmIcsContent(alarms, origin);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-bible-buddy-alarms.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleDayInForm = (dayIdx: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx].sort()
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              <Bell className="w-4 h-4" />
              <span>Three-Layer Mobile Alarm & Reminder Engine</span>
            </div>
            <h1 className="font-serif font-bold text-2xl">
              Phone Study Alarms (Bible & Audiobook Reminders)
            </h1>
            <p className="text-xs text-[var(--text-secondary)] max-w-2xl">
              Combines in-app Web Audio chimes, Service Worker system
              notifications, and one-tap native phone alarm/calendar sync (
              <code>.ics</code>) so your phone reliably reminds you to read the
              Word and listen to your books.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notifPerm !== 'granted' ? (
              <button
                onClick={() => void handleRequestPerm()}
                className="touch-target px-4 py-2.5 rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5"
              >
                <ShieldAlert className="w-4 h-4" />
                Enable Phone Notifications
              </button>
            ) : (
              <span className="px-3 py-2 rounded-xl bg-emerald-500/10 text-emerald-700 text-xs font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Notifications Enabled
              </span>
            )}

            <button
              onClick={handleExportIcsToPhone}
              className="touch-target px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <CalendarCheck className="w-4 h-4" />
              Sync to Native Phone Alarm (.ics)
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Active Alarms List */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-serif font-bold text-lg">
            Your Scheduled Study Alarms ({alarms.length})
          </h2>

          {alarms.map((alarm) => (
            <div
              key={alarm.id}
              className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                alarm.enabled
                  ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] opacity-70'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-2xl font-bold text-[var(--accent-primary)]">
                    {alarm.timeOfDay}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    {alarm.actionType.replace('-', ' ')}
                  </span>
                </div>
                <h3 className="font-serif font-bold text-base">
                  {alarm.label}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Days:{' '}
                  {alarm.daysOfWeek.length === 7
                    ? 'Every Day'
                    : alarm.daysOfWeek.map((d) => DAY_LABELS[d]).join(', ')}{' '}
                  · Chime: {alarm.soundId}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => getAlarmEngine().triggerAlarm(alarm)}
                  className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Test Ring
                </button>

                <button
                  onClick={() => void handleToggleAlarm(alarm)}
                  className={`touch-target px-3.5 py-2 rounded-xl text-xs font-bold ${
                    alarm.enabled
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'bg-[var(--bg-primary)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {alarm.enabled ? 'ON' : 'OFF'}
                </button>

                <button
                  onClick={() => void handleDeleteAlarm(alarm.id)}
                  aria-label="Delete alarm"
                  className="touch-target p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Create New Alarm Form */}
        <form
          onSubmit={handleCreateAlarm}
          className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-4 h-fit"
        >
          <h2 className="font-serif font-bold text-lg flex items-center gap-2">
            <Plus className="w-4 h-4 text-[var(--accent-primary)]" />
            Add New Study Alarm
          </h2>

          <label className="block text-xs font-semibold">
            Alarm Label
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold">
              Time (24h)
              <input
                type="time"
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs font-mono"
              />
            </label>

            <label className="block text-xs font-semibold">
              Study Action When Tapped
              <select
                value={actionType}
                onChange={(e) =>
                  setActionType(e.target.value as ReadingAlarm['actionType'])
                }
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
              >
                <option value="read-bible">Read & Listen to Bible</option>
                <option value="listen-book">Listen to Ministry Book</option>
                <option value="growth-track">Daily Growth Track</option>
                <option value="meditate">Meditation & Stillness</option>
              </select>
            </label>
          </div>

          <label className="block text-xs font-semibold">
            Alarm Chime Sound
            <div className="mt-1 flex items-center gap-2">
              <select
                value={soundId}
                onChange={(e) => setSoundId(e.target.value as BellPreset)}
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
              >
                <option value="morning-chime">Morning Sanctuary Chime</option>
                <option value="singing-bowl">Warm Singing Bowl</option>
                <option value="gentle-bell">Gentle Temple Bell</option>
                <option value="harp-arpeggio">Davidic Harp Arpeggio</option>
              </select>
              <button
                type="button"
                onClick={() => getAudioEngine().playBell(soundId)}
                className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold"
              >
                Preview
              </button>
            </div>
          </label>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold">Repeat Days</span>
            <div className="flex flex-wrap gap-1.5">
              {DAY_LABELS.map((dLabel, idx) => (
                <button
                  key={dLabel}
                  type="button"
                  onClick={() => toggleDayInForm(idx)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                    daysOfWeek.includes(idx)
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                  }`}
                >
                  {dLabel}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="touch-target w-full py-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold shadow-sm hover:opacity-95"
          >
            Save Study Alarm
          </button>
        </form>
      </div>
    </div>
  );
}
