import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** ListNotificationTypes: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class ListNotificationTypesUseCase {
  private readonly repository: Pick<NotificationPort, 'listTypes'>

  constructor(repository: Pick<NotificationPort, 'listTypes'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['listTypes']>): ReturnType<NotificationPort['listTypes']> {
    return this.repository.listTypes(...args)
  }
}
