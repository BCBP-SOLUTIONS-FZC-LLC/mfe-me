import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** GetUnreadCount: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class GetUnreadCountUseCase {
  private readonly repository: Pick<NotificationPort, 'unreadCount'>

  constructor(repository: Pick<NotificationPort, 'unreadCount'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['unreadCount']>): ReturnType<NotificationPort['unreadCount']> {
    return this.repository.unreadCount(...args)
  }
}
