import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** InstallIntegration: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class InstallIntegrationUseCase {
  private readonly repository: Pick<NotificationPort, 'installIntegration'>

  constructor(repository: Pick<NotificationPort, 'installIntegration'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['installIntegration']>): ReturnType<NotificationPort['installIntegration']> {
    return this.repository.installIntegration(...args)
  }
}
