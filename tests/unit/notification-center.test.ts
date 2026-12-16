import { beforeEach, describe, expect, it } from 'vitest';
import { notifications } from '../../src/components/notification-center/index.js';

describe('notifications persistent store', () => {
  beforeEach(() => {
    notifications.clear();
  });

  it('pushes persistent items, tracks unread counts, and supports markRead / markAllRead', () => {
    const a = notifications.push({
      title: 'High CPU',
      message: 'Node 4 exceeded 95%',
      tone: 'warning',
      announce: false,
    });
    const b = notifications.push({
      title: 'Deploy finished',
      tone: 'success',
      read: true,
      announce: false,
    });

    expect(notifications.getItems().map((i) => i.id)).toEqual([b.id, a.id]);
    expect(notifications.getUnreadCount()).toBe(1);

    notifications.markRead(a.id, true);
    expect(notifications.getUnreadCount()).toBe(0);

    notifications.markRead(a.id, false);
    expect(notifications.getUnreadCount()).toBe(1);

    notifications.markAllRead();
    expect(notifications.getUnreadCount()).toBe(0);
  });

  it('dismisses individual items, clears all, and notifies subscribers', () => {
    const counts: number[] = [];
    const unsubscribe = notifications.subscribe((items) => {
      counts.push(items.length);
    });

    const item = notifications.push({ title: 'Alert 1', announce: false });
    notifications.push({ title: 'Alert 2', announce: false });
    notifications.dismiss(item.id);
    notifications.clear();
    unsubscribe();

    expect(counts).toEqual([0, 1, 2, 1, 0]);
    expect(notifications.getItems()).toEqual([]);
  });
});
