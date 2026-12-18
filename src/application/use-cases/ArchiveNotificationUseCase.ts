import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** ArchiveNotification: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class ArchiveNotificationUseCase {
  private readonly repository: Pick<NotificationPort, 'archive'>

  constructor(repository: Pick<NotificationPort, 'archive'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['archive']>): ReturnType<NotificationPort['archive']> {
    return this.repository.archive(...args)
  }
}
