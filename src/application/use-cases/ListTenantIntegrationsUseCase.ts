import type { NotificationPort } from '../../domain/repositories/NotificationPort'

/** ListTenantIntegrations: one operation of NotificationPort, called by the presentation layer's feature hooks. */
export class ListTenantIntegrationsUseCase {
  private readonly repository: Pick<NotificationPort, 'listIntegrations'>

  constructor(repository: Pick<NotificationPort, 'listIntegrations'>) {
    this.repository = repository
  }

  execute(...args: Parameters<NotificationPort['listIntegrations']>): ReturnType<NotificationPort['listIntegrations']> {
    return this.repository.listIntegrations(...args)
  }
}
