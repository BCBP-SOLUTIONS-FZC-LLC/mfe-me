// Service answers (snake_case JSON) to domain types, and domain values to request bodies. Pure: no HTTP
// here, so the contract tests can feed the Swagger-shaped fixtures straight in. A list the service
// answers as `null` or leaves out is an empty list (Go serialises a nil slice as null), never a failure.
// A field the screens depend on that is missing or the wrong type is a MappingError; unknown extra fields
// are ignored (a service may add fields).
import type { Availability, AvailabilityUpdate } from '../../domain/entities/availability'
import type { Delegation, DelegationCreate, DelegationExtend, DelegationExtended, DelegationPolicy, DelegationReassign } from '../../domain/entities/delegation'
import type { MemberPage, RoleLabel, TenantDepartment } from '../../domain/entities/directory'
import type { ChatRelink, InboxPage, MyChannel, NotificationTypeInfo, TenantIntegration } from '../../domain/entities/notifications'
import type { LlmPreferences, LlmPreferencesUpdate, NotificationPreference } from '../../domain/entities/preferences'
import type { Credentials, EmbeddedAvailability, MyProfile, ProfilePatch, UserBatch, UserSummary } from '../../domain/entities/profile'
import type { PresignedUpload, PresignRequest, SignatureConfirmation, SignatureConfirmRequest } from '../../domain/entities/signature'
import { parseCursor } from '../../domain/value-objects/Cursor'
import { parseInstant } from '../../domain/value-objects/Instant'
import { recordVersion } from '../../domain/value-objects/RecordVersion'
import { AVAILABILITY, CHANNELS, DELEGATION_SCOPES, DELEGATION_STATUSES, CHAT_PROVIDERS, DEPARTMENT_LEVELS, URGENCY, USER_SOURCES, USER_STATUSES, WRITING_TONES, type Channel } from '../../domain/vocabulary'
import { MappingError, arrayOrEmpty, boolean, integer, listOf, object, oneOf, oneOfOr, optBoolean, optInteger, optString, string, type Json } from './readers'

const version = (o: Json, key: string, path: string) => {
  try {
    return recordVersion(integer(o, key, path))
  } catch (e) {
    throw e instanceof MappingError ? e : new MappingError(`${path}.${key}`, 'a non-negative integer')
  }
}

/** An optional date-time; a value that is not one is dropped rather than failing the page. */
const optInstant = (o: Json, key: string) => parseInstant(o[key])

const strings = (v: unknown, path: string): string[] =>
  arrayOrEmpty(v, path).map((s, i) => {
    if (typeof s !== 'string') throw new MappingError(`${path}[${i}]`, 'a string')
    return s
  })

// ── User Profile ───────────────────────────────────────────────────────────────────────────────

function embeddedAvailability(v: unknown, path: string): EmbeddedAvailability | undefined {
  if (v === undefined || v === null) return undefined
  const o = object(v, path)
  const status = AVAILABILITY.find((s) => s === o['status'])
  if (!status) return undefined
  const from = optInstant(o, 'ooo_from')
  const until = optInstant(o, 'ooo_until')
  const note = optString(o, 'note')
  const delegate = optString(o, 'delegate_user_id')
  return { status, ...(from ? { oooFrom: from } : {}), ...(until ? { oooUntil: until } : {}), ...(note ? { note } : {}), ...(delegate ? { delegateUserId: delegate } : {}) }
}

/** The credentials map: only string values are kept (the Swagger types it as string → string). */
function credentials(v: unknown, path: string): Credentials {
  if (v === undefined || v === null) return {}
  return Object.fromEntries(Object.entries(object(v, path)).filter((e): e is [string, string] => typeof e[1] === 'string'))
}

/** `GET /users/:id` and the answer of `PATCH /users/:id`. */
export function toMyProfile(body: unknown, path = 'user'): MyProfile {
  const o = object(body, path)
  const availability = embeddedAvailability(o['availability'], `${path}.availability`)
  const updatedAt = optInstant(o, 'updated_at')
  return {
    userId: string(o, 'id', path),
    displayName: string(o, 'display_name', path),
    displayNameOverridden: optBoolean(o, 'display_name_overridden') === true,
    jobTitle: optString(o, 'job_title') ?? '',
    jobTitleOverridden: optBoolean(o, 'job_title_overridden') === true,
    email: string(o, 'email', path),
    // Kept as the service sent it: a stored number that is not E.164 stays until the user changes it.
    phone: (optString(o, 'phone') ?? '') as MyProfile['phone'],
    timezone: optString(o, 'timezone') ?? '',
    locale: optString(o, 'locale') ?? '',
    credentials: credentials(o['credentials'], `${path}.credentials`),
    // A free string in the Swagger: a source this remote does not know reads as local (no directory-override UI).
    source: oneOfOr(o, 'source', USER_SOURCES, 'local'),
    // A free string in the Swagger: the member is looking at their own profile, so an unknown status reads as active.
    status: oneOfOr(o, 'status', USER_STATUSES, 'active'),
    provisional: optBoolean(o, 'provisional') === true,
    ...(availability ? { availability } : {}),
    recordVersion: version(o, 'record_version', path),
    ...(updatedAt ? { updatedAt } : {}),
  }
}

/** A user as a chip or picker shows them. */
export function toUserSummary(body: unknown, path = 'user'): UserSummary {
  const o = object(body, path)
  const availability = embeddedAvailability(o['availability'], `${path}.availability`)
  const job = optString(o, 'job_title')
  return {
    userId: string(o, 'id', path),
    displayName: string(o, 'display_name', path),
    email: string(o, 'email', path),
    ...(job ? { jobTitle: job } : {}),
    // An unknown status reads as disabled: safer than offering someone the service does not describe.
    status: oneOfOr(o, 'status', USER_STATUSES, 'disabled'),
    ...(availability ? { availability: availability.status } : {}),
    provisional: optBoolean(o, 'provisional') === true,
    recordVersion: version(o, 'record_version', path),
  }
}

export function toUserBatch(body: unknown): UserBatch {
  const o = object(body, 'batch')
  return {
    users: arrayOrEmpty(o['users'], 'batch.users').map((u, i) => toUserSummary(u, `batch.users[${i}]`)),
    missing: strings(o['missing'], 'batch.missing'),
  }
}

export function toProfilePatchBody(p: ProfilePatch): Json {
  return {
    ...(p.displayName !== undefined ? { display_name: p.displayName } : {}),
    ...(p.displayNameOverridden !== undefined ? { display_name_overridden: p.displayNameOverridden } : {}),
    ...(p.jobTitle !== undefined ? { job_title: p.jobTitle } : {}),
    ...(p.jobTitleOverridden !== undefined ? { job_title_overridden: p.jobTitleOverridden } : {}),
    ...(p.phone !== undefined ? { phone: p.phone } : {}),
    ...(p.timezone !== undefined ? { timezone: p.timezone } : {}),
    ...(p.locale !== undefined ? { locale: p.locale } : {}),
    ...(p.credentials !== undefined ? { credentials: { ...p.credentials } } : {}),
    ...(p.deleteCredentials !== undefined ? { delete_credentials: [...p.deleteCredentials] } : {}),
    expected_version: p.expectedVersion,
  }
}

export function toAvailability(body: unknown): Availability {
  const o = object(body, 'availability')
  const from = optInstant(o, 'ooo_from')
  const until = optInstant(o, 'ooo_until')
  const note = optString(o, 'note')
  const delegate = optString(o, 'delegate_user_id')
  const updatedAt = optInstant(o, 'updated_at')
  return {
    status: oneOf(o, 'status', AVAILABILITY, 'availability'),
    ...(from ? { oooFrom: from } : {}),
    ...(until ? { oooUntil: until } : {}),
    ...(note ? { note } : {}),
    ...(delegate ? { delegateUserId: delegate } : {}),
    recordVersion: version(o, 'record_version', 'availability'),
    ...(updatedAt ? { updatedAt } : {}),
  }
}

/** Never carries `delegate_user_id` (LLD §7.4). */
export function toAvailabilityBody(u: AvailabilityUpdate): Json {
  return {
    status: u.status,
    ...(u.oooFrom ? { ooo_from: u.oooFrom } : {}),
    ...(u.oooUntil ? { ooo_until: u.oooUntil } : {}),
    note: u.note,
    expected_version: u.expectedVersion,
  }
}

export function toLlmPreferences(body: unknown): LlmPreferences {
  const o = object(body, 'llmPreferences')
  const updatedAt = optInstant(o, 'updated_at')
  return {
    preferredModel: string(o, 'preferred_model', 'llmPreferences'),
    writingTone: oneOf(o, 'writing_tone', WRITING_TONES, 'llmPreferences'),
    templates: strings(o['templates'], 'llmPreferences.templates'),
    contextDocuments: strings(o['context_documents'], 'llmPreferences.context_documents'),
    recordVersion: version(o, 'record_version', 'llmPreferences'),
    ...(updatedAt ? { updatedAt } : {}),
  }
}

export function toLlmPreferencesBody(u: LlmPreferencesUpdate): Json {
  return {
    preferred_model: u.preferredModel,
    writing_tone: u.writingTone,
    templates: [...u.templates],
    context_documents: [...u.contextDocuments],
    ...(u.expectedVersion !== undefined ? { expected_version: u.expectedVersion } : {}),
  }
}

export function toNotificationPreferences(body: unknown): NotificationPreference[] {
  return arrayOrEmpty(object(body, 'notificationPreferences')['preferences'], 'notificationPreferences.preferences').map((v, i) => {
    const path = `notificationPreferences.preferences[${i}]`
    const o = object(v, path)
    // The channel list is a free string in the Swagger: a code this remote does not know is left out, not shown raw.
    // It is not shown, but it is kept and sent back on a save: the PUT replaces the list, and a save must not erase it.
    const all = strings(o['channels'], `${path}.channels`)
    const channels = all.filter((c): c is Channel => (CHANNELS as readonly string[]).includes(c))
    const unknown = all.filter((c) => !(CHANNELS as readonly string[]).includes(c))
    return { eventType: string(o, 'event_type', path), channels, ...(unknown.length > 0 ? { unknownChannels: unknown } : {}), urgencyThreshold: oneOf(o, 'urgency_threshold', URGENCY, path) }
  })
}

export const toNotificationPreferencesBody = (list: readonly NotificationPreference[]): Json => ({
  preferences: list.map((p) => ({ event_type: p.eventType, channels: [...p.channels, ...(p.unknownChannels ?? [])], urgency_threshold: p.urgencyThreshold })),
})

export const toPresignBody = (r: PresignRequest): Json => ({ content_type: r.contentType, byte_size: r.byteSize })

/** The answer carries no content type: it is the one the request named, bound to the URL. */
export function toPresignedUpload(body: unknown, contentType: PresignRequest['contentType']): PresignedUpload {
  const o = object(body, 'presign')
  return { uploadUrl: string(o, 'upload_url', 'presign'), objectKey: string(o, 'object_key', 'presign'), expiresIn: integer(o, 'expires_in', 'presign'), contentType }
}

export const toConfirmBody = (r: SignatureConfirmRequest): Json => ({ object_key: r.objectKey, sha256: r.sha256 })

/** `201` is the first signature, `200` a replacement. */
export function toSignatureConfirmation(body: unknown, status: number): SignatureConfirmation {
  const o = object(body, 'signature')
  const updatedAt = optInstant(o, 'updated_at')
  return {
    signatureImageHash: string(o, 'signature_image_hash', 'signature'),
    signatureKey: string(o, 'signature_key', 'signature'),
    ...(updatedAt ? { updatedAt } : {}),
    outcome: status === 201 ? 'created' : 'replaced',
  }
}

// ── Delegation ─────────────────────────────────────────────────────────────────────────────────

export function toDelegation(body: unknown, path = 'delegation'): Delegation {
  const o = object(body, path)
  const scopeId = optString(o, 'scope_id')
  const startsAt = optInstant(o, 'starts_at')
  const endsAt = optInstant(o, 'ends_at')
  const reviewDueAt = optInstant(o, 'review_due_at')
  const reviewWindowDays = optInteger(o, 'review_window_days')
  return {
    delegationId: string(o, 'delegation_id', path),
    delegatorId: string(o, 'delegator_id', path),
    delegateId: string(o, 'delegate_id', path),
    // A free string in the Swagger: a scope this remote does not know reads as `tender`, which the list shows as "other".
    scope: oneOfOr(o, 'scope', DELEGATION_SCOPES, 'tender'),
    ...(scopeId ? { scopeId } : {}),
    ...(startsAt ? { startsAt } : {}),
    ...(endsAt ? { endsAt } : {}),
    ...(reviewDueAt ? { reviewDueAt } : {}),
    ...(reviewWindowDays !== undefined ? { reviewWindowDays } : {}),
    // A free string in the Swagger: DLG-3 says a cancelled delegation becomes `cancelled`, and any other unknown value is not live either.
    status: oneOfOr(o, 'status', DELEGATION_STATUSES, 'ended'),
    recordVersion: version(o, 'record_version', path),
  }
}

export function toDelegations(body: unknown): Delegation[] {
  return arrayOrEmpty(object(body, 'delegations')['items'], 'delegations.items').map((v, i) => toDelegation(v, `delegations.items[${i}]`))
}

export function toDelegationCreateBody(r: DelegationCreate): Json {
  return {
    delegate_id: r.delegateId,
    scope: r.scope,
    ...(r.scopeId ? { scope_id: r.scopeId } : {}),
    ...(r.startsAt ? { starts_at: r.startsAt } : {}),
    ...(r.endsAt ? { ends_at: r.endsAt } : {}),
    ...(r.note ? { ooo_note: r.note } : {}),
  }
}

export const toExtendBody = (r: DelegationExtend): Json => ({ extend_days: r.extendDays, record_version: r.recordVersion })

export function toDelegationExtended(body: unknown): DelegationExtended {
  const o = object(body, 'extended')
  const reviewDueAt = optInstant(o, 'review_due_at')
  return { delegationId: string(o, 'delegation_id', 'extended'), recordVersion: version(o, 'record_version', 'extended'), ...(reviewDueAt ? { reviewDueAt } : {}) }
}

export function toReassignBody(r: DelegationReassign): Json {
  return {
    ...(r.newDelegateId ? { new_delegate_id: r.newDelegateId } : {}),
    ...(r.scope ? { scope: r.scope } : {}),
    ...(r.scopeId ? { scope_id: r.scopeId } : {}),
    ...(r.endsAt ? { ends_at: r.endsAt } : {}),
    ...(r.reason ? { reason: r.reason } : {}),
    record_version: r.recordVersion,
  }
}

export function toDelegationPolicy(body: unknown): DelegationPolicy {
  const o = object(body, 'delegationPolicy')
  return { maxDurationDays: integer(o, 'max_duration_days', 'delegationPolicy'), reviewWindowDays: integer(o, 'review_window_days', 'delegationPolicy') }
}

// ── Org & Membership (read only) ───────────────────────────────────────────────────────────────

export function toMemberPage(body: unknown): MemberPage {
  const o = object(body, 'members')
  const next = parseCursor(o['next_cursor'])
  return {
    members: arrayOrEmpty(o['items'], 'members.items').map((v, i) => {
      const path = `members.items[${i}]`
      const m = object(v, path)
      return { userId: string(m, 'user_id', path), // A free string in the Swagger (the membership enum also has `left`): anything but `active` is not offered in a picker.
      status: oneOfOr(m, 'status', ['active', 'suspended'] as const, 'suspended') }
    }),
    ...(next ? { nextCursor: next } : {}),
  }
}

export function toTenantDepartments(body: unknown): TenantDepartment[] {
  return arrayOrEmpty(object(body, 'departments')['items'], 'departments.items').map((v, i) => {
    const path = `departments.items[${i}]`
    const o = object(v, path)
    return {
      departmentId: string(o, 'department_id', path),
      code: string(o, 'code', path),
      name: string(o, 'name', path),
      isActive: boolean(o, 'is_active', path),
      recordVersion: version(o, 'record_version', path),
    }
  })
}

export function toRoleLabels(body: unknown): RoleLabel[] {
  return arrayOrEmpty(object(body, 'roleLabels')['items'], 'roleLabels.items').map((v, i) => {
    const path = `roleLabels.items[${i}]`
    const o = object(v, path)
    return { roleCode: oneOf(o, 'role_code', DEPARTMENT_LEVELS, path), displayName: string(o, 'display_name', path), recordVersion: version(o, 'record_version', path) }
  })
}

// ── Notification service (shapes inferred; pin to its Swagger when vendored) ───────────────────

export function toInboxPage(body: unknown): InboxPage {
  const o = object(body, 'notifications')
  const items = listOf(o, ['items'], 'notifications').map((v, i) => {
    const n = object(v, `notifications.items[${i}]`)
    const path = `notifications.items[${i}]`
    const body = optString(n, 'body')
    const createdAt = optInstant(n, 'created_at')
    return {
      id: string(n, 'id', path),
      type: string(n, 'type', path),
      title: string(n, 'title', path),
      ...(body ? { body } : {}),
      read: typeof n['read_at'] === 'string' || optBoolean(n, 'read') === true,
      archived: typeof n['archived_at'] === 'string' || optBoolean(n, 'archived') === true,
      ...(createdAt ? { createdAt } : {}),
    }
  })
  const next = optString(o, 'next_cursor')
  return { items, ...(next ? { nextCursor: next } : {}) }
}

export function toUnreadCount(body: unknown): number {
  const o = object(body, 'unread')
  // The key is not in any Swagger yet: accept the likely names, and fail if none is there.
  const key = ['count', 'unread_count', 'unread'].find((k) => typeof o[k] === 'number') ?? 'count'
  return integer(o, key, 'unread')
}

const provider = (v: unknown) => CHAT_PROVIDERS.find((p) => p === v)

export function toMyChannels(body: unknown): MyChannel[] {
  const o = object(body, 'channels')
  return listOf(o, ['items', 'channels'], 'channels').map((v, i) => {
    const c = object(v, `channels.items[${i}]`)
    const p = provider(c['provider'])
    return { channel: string(c, 'channel', `channels.items[${i}]`), enabled: optBoolean(c, 'enabled') ?? true, ...(p ? { provider: p } : {}), linked: optBoolean(c, 'linked') ?? false }
  })
}

export function toChatRelink(body: unknown): ChatRelink {
  return { url: string(object(body, 'relink'), 'url', 'relink') }
}

/** Only types a member may set preferences for: editable, and active or awaiting a source. */
export function toNotificationTypes(body: unknown): NotificationTypeInfo[] {
  const o = object(body, 'notification_types')
  return listOf(o, ['items', 'types'], 'notification_types').flatMap((v, i) => {
    const t = object(v, `notification_types.items[${i}]`)
    const status = optString(t, 'status')
    if (optBoolean(t, 'prefs_editable') !== true || (status !== undefined && status !== 'active' && status !== 'awaiting_source')) return []
    return [{ code: string(t, 'code', `notification_types.items[${i}]`), category: optString(t, 'category') ?? '' }]
  })
}

export function toTenantIntegrations(body: unknown): TenantIntegration[] {
  const o = object(body, 'integrations')
  return listOf(o, ['items', 'integrations'], 'integrations').flatMap((v, i) => {
    const t = object(v, `integrations.items[${i}]`)
    const p = provider(t['provider'])
    if (!p) return []
    const name = optString(t, 'workspace_name')
    const channel = optString(t, 'default_channel')
    return [{ provider: p, connected: optBoolean(t, 'connected') ?? false, ...(name ? { workspaceName: name } : {}), ...(channel ? { defaultChannel: channel } : {}) }]
  })
}
