import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** UnlinkChat: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class UnlinkChatUseCase {
  private readonly repository: Pick<NotificationPort, 'unlinkChat'>

  constructor(repository: Pick<NotificationPort, 'unlinkChat'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['unlinkChat']>): ReturnType<NotificationPort['unlinkChat']> {
    return this.repository.unlinkChat(...args)
  }
}
