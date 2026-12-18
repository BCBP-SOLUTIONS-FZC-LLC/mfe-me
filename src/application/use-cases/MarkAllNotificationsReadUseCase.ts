import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** MarkAllNotificationsRead: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class MarkAllNotificationsReadUseCase {
  private readonly repository: Pick<NotificationPort, 'markAllRead'>

  constructor(repository: Pick<NotificationPort, 'markAllRead'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['markAllRead']>): ReturnType<NotificationPort['markAllRead']> {
    return this.repository.markAllRead(...args)
  }
}
