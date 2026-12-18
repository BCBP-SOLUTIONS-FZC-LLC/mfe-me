// The inbox (list, unread count, read, read-all, archive), the types a member may set preferences for, and
// my channels with their chat links. Every write refreshes the inbox and the unread count together.
import type { ChatProvider } from '../../../domain/vocabulary'
import { useMeUseCases } from '../services'
import { useTrackedInfiniteQuery, useTrackedMutation, useTrackedQuery } from '../tracked'
import { useMeKeys } from '../workspace'

const PAGE = 20

export function useInbox(unreadOnly: boolean) {
  const useCases = useMeUseCases()
  const { keys } = useMeKeys()
  return useTrackedInfiniteQuery({
    resource: 'inbox',
    queryKey: keys.inbox({ unreadOnly }),
    queryFn: (cursor, signal) => useCases.listInbox.execute({ limit: PAGE, unreadOnly, ...(cursor ? { cursor } : {}) }, signal),
    nextCursor: (page) => page.nextCursor,
  })
}

export function useUnreadCount() {
  const useCases = useMeUseCases()
  const { keys } = useMeKeys()
  return useTrackedQuery({ resource: 'unread_count', queryKey: keys.unreadCount(), staleTime: 30_000, queryFn: (signal) => useCases.getUnreadCount.execute(signal) })
}

// keys.inbox() with no params is not a prefix of keys.inbox({unreadOnly}); invalidate by the resource prefix instead.
const inboxPrefix = (keys: ReturnType<typeof useMeKeys>['keys']) => [keys.inbox().slice(0, 3), keys.unreadCount()]

export function useMarkRead() {
  const useCases = useMeUseCases()
  return useTrackedMutation<string, void>({ action: 'mark_notification_read', mutationFn: (id) => useCases.markNotificationRead.execute(id), invalidate: inboxPrefix })
}

export function useMarkAllRead() {
  const useCases = useMeUseCases()
  return useTrackedMutation<void, void>({ action: 'mark_all_notifications_read', mutationFn: () => useCases.markAllNotificationsRead.execute(), invalidate: inboxPrefix })
}

export function useArchive() {
  const useCases = useMeUseCases()
  return useTrackedMutation<string, void>({ action: 'archive_notification', mutationFn: (id) => useCases.archiveNotification.execute(id), invalidate: inboxPrefix })
}

export function useNotificationTypes() {
  const useCases = useMeUseCases()
  const { keys } = useMeKeys()
  return useTrackedQuery({ resource: 'notification_types', queryKey: keys.notificationTypes(), staleTime: 300_000, queryFn: (signal) => useCases.listNotificationTypes.execute(signal) })
}

export function useMyChannels() {
  const useCases = useMeUseCases()
  const { keys } = useMeKeys()
  return useTrackedQuery({ resource: 'my_channels', queryKey: keys.myChannels(), queryFn: (signal) => useCases.listMyChannels.execute(signal) })
}

/** Starts a link or re-link; the answer is the provider URL to continue at. */
export function useRelinkChat() {
  const useCases = useMeUseCases()
  return useTrackedMutation<ChatProvider, { url: string }>({ action: 'link_chat', mutationFn: (p) => useCases.relinkChat.execute(p) })
}

export function useConfirmChat() {
  const useCases = useMeUseCases()
  return useTrackedMutation<ChatProvider, void>({ action: 'link_chat', mutationFn: (p) => useCases.confirmChat.execute(p), invalidate: (keys) => [keys.myChannels()] })
}

export function useUnlinkChat() {
  const useCases = useMeUseCases()
  return useTrackedMutation<ChatProvider, void>({ action: 'unlink_chat', mutationFn: (p) => useCases.unlinkChat.execute(p), invalidate: (keys) => [keys.myChannels()] })
}
