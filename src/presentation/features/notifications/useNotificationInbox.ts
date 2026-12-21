// The inbox (list, unread count, read, read-all, archive), the types a member may set preferences for, and
// my channels with their chat links. Every write refreshes the inbox and the unread count together.
import type { ChatProvider } from '../../../domain/vocabulary'
import { useMeUseCases } from '../services'
import { useFollowProviderLink } from './providerLink'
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

const inboxPrefix = (keys: ReturnType<typeof useMeKeys>['keys']) => [keys.inboxAll(), keys.unreadCount()]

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

/** Starts a link or re-link and follows the provider URL the service answers (nothing of it is kept). */
export function useRelinkChat() {
  const useCases = useMeUseCases()
  const follow = useFollowProviderLink()
  return useTrackedMutation<ChatProvider, void>({
    action: 'link_chat',
    mutationFn: async (p) => {
      follow((await useCases.relinkChat.execute(p)).url)
    },
  })
}

export function useConfirmChat() {
  const useCases = useMeUseCases()
  return useTrackedMutation<ChatProvider, void>({ action: 'link_chat', mutationFn: (p) => useCases.confirmChat.execute(p), invalidate: (keys) => [keys.myChannels()] })
}

export function useUnlinkChat() {
  const useCases = useMeUseCases()
  return useTrackedMutation<ChatProvider, void>({ action: 'unlink_chat', mutationFn: (p) => useCases.unlinkChat.execute(p), invalidate: (keys) => [keys.myChannels()] })
}
