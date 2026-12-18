import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** ConfirmChat: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class ConfirmChatUseCase {
  private readonly repository: Pick<NotificationPort, 'confirmChat'>

  constructor(repository: Pick<NotificationPort, 'confirmChat'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['confirmChat']>): ReturnType<NotificationPort['confirmChat']> {
    return this.repository.confirmChat(...args)
  }
}
