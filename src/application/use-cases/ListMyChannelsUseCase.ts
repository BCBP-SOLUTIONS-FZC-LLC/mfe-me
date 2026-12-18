import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** ListMyChannels: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class ListMyChannelsUseCase {
  private readonly repository: Pick<NotificationPort, 'listChannels'>

  constructor(repository: Pick<NotificationPort, 'listChannels'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['listChannels']>): ReturnType<NotificationPort['listChannels']> {
    return this.repository.listChannels(...args)
  }
}
