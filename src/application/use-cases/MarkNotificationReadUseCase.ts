import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** MarkNotificationRead: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class MarkNotificationReadUseCase {
  private readonly repository: Pick<NotificationPort, 'markRead'>

  constructor(repository: Pick<NotificationPort, 'markRead'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['markRead']>): ReturnType<NotificationPort['markRead']> {
    return this.repository.markRead(...args)
  }
}
