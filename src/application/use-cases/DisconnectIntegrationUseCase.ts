import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** DisconnectIntegration: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class DisconnectIntegrationUseCase {
  private readonly repository: Pick<NotificationPort, 'disconnectIntegration'>

  constructor(repository: Pick<NotificationPort, 'disconnectIntegration'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['disconnectIntegration']>): ReturnType<NotificationPort['disconnectIntegration']> {
    return this.repository.disconnectIntegration(...args)
  }
}
