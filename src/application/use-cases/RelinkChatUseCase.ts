import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** RelinkChat: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class RelinkChatUseCase {
  private readonly repository: Pick<NotificationPort, 'relinkChat'>

  constructor(repository: Pick<NotificationPort, 'relinkChat'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['relinkChat']>): ReturnType<NotificationPort['relinkChat']> {
    return this.repository.relinkChat(...args)
  }
}
