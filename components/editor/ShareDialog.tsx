'use client';

import { useEffect, useState } from 'react';
import { useStudioDialog } from './useStudioDialog';
import { Check, Clock, Copy, Download, Globe, Lock, X } from 'lucide-react';
import { useTranslator } from '../common/LocaleProvider';
import WorldReleasePanel from '../worlds/WorldReleasePanel';

interface ShareDialogProps {
  projectId: string;
  initialVisibility: string;
  initialModerationStatus?: string;
  isWorldBuilder?: boolean;
  /** Authoritative editor revision; a World Builder submission pins to it. */
  projectRevision?: number;
  onClose: () => void;
  onVisibilityChange?: (visibility: string, moderationStatus: string) => void;
  /**
   * Every project-graph write needs `If-Match` + `Idempotency-Key`; the
   * editor supplies them through this adapter. Without it the toggle hit a
   * 428 that surfaced as "Couldn't update sharing" — the second way Share
   * was broken after the 501. Optional only so the static-markup tests can
   * render the dialog without an editor around it.
   */
  writeAdapter?: {
    projectId: string;
    revisionRef: { current: number };
    editingSessionId: string;
  };
}

/**
 * Publication controls for ordinary projects, or a truthful private-draft
 * status for Phase 1 World Builder projects.
 */
export function ShareDialog({
  projectId,
  initialVisibility,
  initialModerationStatus = 'pending',
  isWorldBuilder = false,
  projectRevision = 0,
  onClose,
  onVisibilityChange,
  writeAdapter,
}: ShareDialogProps) {
  const t = useTranslator();
  const [visibility, setVisibility] = useState(initialVisibility);
  const [moderationStatus, setModerationStatus] = useState(initialModerationStatus);
  const [busy, setBusy] = useState(false);
  const dialogRef = useStudioDialog(true, () => { if (!busy) onClose(); });
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [needsAccount, setNeedsAccount] = useState(false);
  /** Which revision strangers play vs. what the owner has now; null until loaded. */
  const [publication, setPublication] = useState<{
    publishedRevision: number | null;
    pendingRevision: number | null;
    rejectedRevision: number | null;
    currentRevision: number;
  } | null>(null);
  const [updateSent, setUpdateSent] = useState(false);

  // A template world is private by construction. Treat the server-provided
  // identity as authoritative here so stale or forged client metadata cannot
  // make a release link/control appear in the editor.
  const isPrivateDraft = isWorldBuilder;
  const isPublic = !isPrivateDraft && visibility === 'public';
  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/play/${projectId}` : '';

  const setPublished = async (makePublic: boolean) => {
    setBusy(true);
    setError(null);
    try {
      // Only visibility is settable here. Sending `is_published` made the
      // route answer 501 `publication_moved`, and that literal string was
      // what a child read after clicking Share. Publication itself is a
      // reviewed step that a moderator completes.
      const body = { visibility: makePublic ? 'public' : 'private' };
      const response = writeAdapter
        ? await (await import('@/lib/editor/commandWrite')).commandWrite({
            url: `/api/projects/${projectId}`,
            method: 'PATCH',
            body,
            revisionRef: writeAdapter.revisionRef,
            editingSessionId: writeAdapter.editingSessionId,
            projectId: writeAdapter.projectId,
          })
        : await fetch(`/api/projects/${projectId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        // `reason` is a sentence written for the child; `error` is a code.
        setError(data?.reason || t('editor.share.updateFailed'));
        // Guests must register before publishing; point them at signup rather
        // than leaving a dead-end error.
        setNeedsAccount(data?.error === 'Account needed');
        return;
      }
      setNeedsAccount(false);

      const next = data?.project?.visibility ?? (makePublic ? 'public' : 'private');
      const nextModeration = data?.project?.moderation_status ?? moderationStatus;
      setVisibility(next);
      setModerationStatus(nextModeration);
      onVisibilityChange?.(next, nextModeration);
    } catch {
      setError(t('editor.share.serverUnreachable'));
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(t('editor.share.copyFailed'));
    }
  };

  const rejected = isPublic && moderationStatus === 'rejected';

  // Approval freezes a snapshot; edits after it wait for review. Ask the
  // server where things stand so the dialog can say so instead of implying
  // the link shows whatever the child just changed.
  const isPublishedNow = !isPrivateDraft && visibility === 'public' && moderationStatus === 'published';
  useEffect(() => {
    if (!isPublishedNow) return;
    let cancelled = false;
    fetch(`/api/projects/${projectId}/publication`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!cancelled && data) setPublication(data); })
      .catch(() => { /* the dialog still works without it */ });
    return () => { cancelled = true; };
  }, [isPublishedNow, projectId, updateSent]);

  const submitUpdate = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/publication`, { method: 'POST' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.reason || t('editor.share.updateFailed'));
        return;
      }
      setUpdateSent(true);
    } catch {
      setError(t('editor.share.serverUnreachable'));
    } finally {
      setBusy(false);
    }
  };

  const hasUnpublishedEdits =
    publication !== null &&
    publication.publishedRevision !== null &&
    publication.currentRevision > publication.publishedRevision;
  const updatePending = publication?.pendingRevision !== null && publication?.pendingRevision !== undefined
    && publication.pendingRevision >= (publication.publishedRevision ?? -1);
  const updateRejected = !updatePending && publication?.rejectedRevision != null;
  // Public but not yet reviewed: the link would 404 for anyone else, so say
  // so instead of handing out a link that does not work.
  const published = isPublishedNow;
  const pendingReview = isPublic && !rejected && !published;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="share-heading" tabIndex={-1} className="max-h-[91dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-violet-100 bg-violet-50 px-6 py-5">
          <h2 id="share-heading" className="font-[family-name:var(--display)] text-2xl font-semibold">
            {isPrivateDraft ? t('editor.share.privateDraft') : t('share.title')}
          </h2>
          <button
            disabled={busy} onClick={onClose}
            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label={t('editor.common.close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          {/*
            World Builder projects release through review rather than the
            legacy visibility toggle. Everything below this branch is the
            original ordinary-project flow and is deliberately unchanged.
          */}
          {isPrivateDraft ? (
            <WorldReleasePanel projectId={projectId} projectRevision={projectRevision} />
          ) : (
          <>
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            {published ? (
              <Globe className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            ) : pendingReview ? (
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            ) : (
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
            )}
            <div className="text-sm">
              <div className="font-semibold text-slate-900">
                {published ? t('share.public') : pendingReview ? t('editor.share.pendingReview') : t('share.private')}
              </div>
              <p className="mt-0.5 leading-relaxed text-slate-600">
                {published ? t('share.publicBody') : pendingReview ? t('editor.share.pendingReviewBody') : t('share.privateBody')}
              </p>
            </div>
          </div>

          {rejected && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-800">
              {t('editor.share.flaggedContent')}
            </p>
          )}

          {published && (
            <div className="flex items-center gap-2">
              <input
                readOnly
                aria-label={t('share.copy')} value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
              />
              <button
                onClick={copyLink}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? t('share.copied') : t('share.copy')}
              </button>
            </div>
          )}

          {published && publication && (
            <div className="rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
              {updateSent || updatePending ? (
                <p>{updateSent ? t('editor.share.updateSent') : t('editor.share.updatePending')}</p>
              ) : updateRejected ? (
                <p>{t('editor.share.updateRejected')}</p>
              ) : hasUnpublishedEdits ? (
                <p>{t('editor.share.unpublishedEdits')}</p>
              ) : (
                <p>{t('editor.share.publicUpToDate')}</p>
              )}
              {!updateSent && !updatePending && (hasUnpublishedEdits || updateRejected) && (
                <button
                  type="button"
                  onClick={submitUpdate}
                  disabled={busy}
                  className="mt-2 rounded-xl bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {t('editor.share.submitUpdate')}
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">
              <p>{error}</p>
              {needsAccount && (
                <a
                  href="/auth/signup"
                  className="mt-2 inline-block font-semibold underline"
                >
                  {t('editor.share.createAccount')}
                </a>
              )}
            </div>
          )}

          <button
              onClick={() => setPublished(!isPublic)}
              disabled={busy}
              className={`w-full rounded-full px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
                isPublic
                  ? 'border border-slate-200 text-slate-700 hover:border-slate-300'
                  : 'bg-violet-600 text-white hover:bg-violet-700'
              }`}
            >
              {busy ? t('editor.share.working') : isPublic ? t('share.makePrivate') : t('share.makePublic')}
            </button>
          </>
          )}

          {/* Export gives you a portable copy of the whole project — there was
              previously no way to get a project out of the product at all, and
              it stays available to World Builder and ordinary projects alike. */}
          <a
            href={`/api/projects/${projectId}/export`}
            className="studio-secondary w-full text-sm"
          >
            <Download size={17} />{t('share.download')}
          </a>
        </div>
      </div>
    </div>
  );
}
