import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** ListInbox: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class ListInboxUseCase {
  private readonly repository: Pick<NotificationPort, 'listInbox'>

  constructor(repository: Pick<NotificationPort, 'listInbox'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['listInbox']>): ReturnType<NotificationPort['listInbox']> {
    return this.repository.listInbox(...args)
  }
}
