import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** SetDefaultChannel: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class SetDefaultChannelUseCase {
  private readonly repository: Pick<NotificationPort, 'setDefaultChannel'>

  constructor(repository: Pick<NotificationPort, 'setDefaultChannel'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['setDefaultChannel']>): ReturnType<NotificationPort['setDefaultChannel']> {
    return this.repository.setDefaultChannel(...args)
  }
}
