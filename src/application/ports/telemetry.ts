// The port the use cases and feature hooks record through. The adapter (infrastructure/telemetry)
// turns these into the Tier 3 iam_me_* metrics; presentation and application never import the SDK's metrics.
import type { ActionOutcome, LoadOutcome, LoadResource, MeAction, UploadStage } from '../../domain/events/me-events'

/** A started measurement: finish it once, with its outcome. A second call is ignored. */
export interface Measurement<O> {
  /** `error` is the failure behind a `failure` or `error` outcome; only its safe fields are logged. */
  finish(outcome: O, error?: unknown): void
}

export interface MeTelemetry {
  /** A data load starts; finish with `success` or `error`. Superseded loads are never finished. */
  loadStarted(resource: LoadResource): Measurement<LoadOutcome>
  /** A write starts; finish with `success`, `failure` (business rejection) or `error` (fault). */
  actionStarted(action: MeAction): Measurement<ActionOutcome>
  /** A signature upload failed at `stage`. */
  signatureUploadFailed(stage: UploadStage): void
  /**
   * Runs `work` in a trace span (`me.load` or `me.action`) so the API call it makes is a child of it, and returns
   * what `work` returns. A rejection is recorded on the span and rethrown.
   */
  traced<T>(kind: 'load' | 'action', name: string, work: () => Promise<T>): Promise<T>
}
