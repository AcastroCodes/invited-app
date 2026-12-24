import { DEFAULT_INVITATION } from '../data/defaultInvitation';
import api from '../../../../lib/api';
import type {
  InvitationSchema,
  OfflineQueueItem,
  RsvpSubmission,
  UploadedAsset,
} from '../types/invitation';

const STORAGE_KEYS = {
  invitation: 'invitededitor.invitation.v1',
  queue: 'invitededitor.offline_queue.v1',
  rsvps: 'invitededitor.rsvps.v1',
  apiBaseUrl: 'invitededitor.api_base_url.v1',
  etag: 'invitededitor.etag.v1',
} as const;

export interface SaveResult {
  invitation: InvitationSchema;
  status: 'saved' | 'offline_pending' | 'conflict';
  message?: string;
}

export interface PublishResult {
  invitation: InvitationSchema;
  publicUrl: string;
  offline: boolean;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function safeClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Validate structural integrity of an imported or loaded InvitationSchema JSON.
 */
export function validateInvitationSchema(input: unknown): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['El documento debe ser un objeto JSON válido.'] };
  }
  const obj = input as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) errors.push('Falta campo "id".');
  if (typeof obj.slug !== 'string' || !obj.slug.trim()) errors.push('Falta campo "slug".');
  if (!obj.canvas || typeof obj.canvas !== 'object') errors.push('Falta objeto "canvas".');
  if (!obj.theme || typeof obj.theme !== 'object') errors.push('Falta objeto "theme".');
  if (!Array.isArray(obj.scenes) || obj.scenes.length === 0) {
    errors.push('El arreglo "scenes" debe contener al menos una escena.');
  } else {
    obj.scenes.forEach((scene, idx) => {
      if (!scene || typeof scene !== 'object') {
        errors.push(`Escena #${idx + 1} inválida.`);
        return;
      }
      const s = scene as Record<string, unknown>;
      if (!s.camera || typeof s.camera !== 'object') {
        errors.push(`Escena "${String(s.name ?? idx + 1)}" no tiene objeto "camera".`);
      }
      if (!Array.isArray(s.elements)) {
        errors.push(`Escena "${String(s.name ?? idx + 1)}" no tiene arreglo "elements".`);
      }
    });
  }
  return { valid: errors.length === 0, errors };
}

/**
 * InvitationApiClient: REST client designed for Laravel 12/13 + MySQL backend.
 * Includes debounced autosave, ETag cache support, optimistic version conflict (409),
 * localStorage offline queue, and automatic fallback to sample JSON when API is unreachable.
 */
export class InvitationApiClient {
  private baseUrl: string;
  private debounceTimer: number | null = null;
  private inFlight = false;

  constructor(baseUrl?: string) {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.apiBaseUrl) : null;
    const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL;
    this.baseUrl = (baseUrl ?? saved ?? envUrl ?? '').replace(/\/+$/, '');
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setBaseUrl(url: string): void {
    this.baseUrl = url.trim().replace(/\/+$/, '');
    if (typeof window !== 'undefined') {
      if (this.baseUrl) {
        localStorage.setItem(STORAGE_KEYS.apiBaseUrl, this.baseUrl);
      } else {
        localStorage.removeItem(STORAGE_KEYS.apiBaseUrl);
      }
    }
  }

  private isRemoteConfigured(): boolean {
    return this.baseUrl.length > 0;
  }

  private endpoint(path: string): string {
    return `${this.baseUrl}${path}`;
  }

  public loadLocalInvitation(): InvitationSchema {
    const stored = readJson<InvitationSchema | null>(STORAGE_KEYS.invitation, null);
    if (stored && validateInvitationSchema(stored).valid) {
      return stored;
    }
    const seed = safeClone(DEFAULT_INVITATION);
    writeJson(STORAGE_KEYS.invitation, seed);
    return seed;
  }

  public getOfflineQueue(): OfflineQueueItem[] {
    return readJson<OfflineQueueItem[]>(STORAGE_KEYS.queue, []);
  }

  private enqueue(kind: OfflineQueueItem['kind'], payload: unknown): void {
    const queue = this.getOfflineQueue();
    const filtered =
      kind === 'save_invitation'
        ? queue.filter((q) => q.kind !== 'save_invitation')
        : queue;
    filtered.push({
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind,
      payload,
      createdAt: new Date().toISOString(),
    });
    writeJson(STORAGE_KEYS.queue, filtered);
  }

  private clearQueueByKind(kind: OfflineQueueItem['kind']): void {
    const queue = this.getOfflineQueue().filter((q) => q.kind !== kind);
    writeJson(STORAGE_KEYS.queue, queue);
  }

  public getRsvps(slug?: string): RsvpSubmission[] {
    const all = readJson<RsvpSubmission[]>(STORAGE_KEYS.rsvps, []);
    return slug ? all.filter((r) => r.invitationSlug === slug) : all;
  }

  /**
   * GET /api/invitations/{slug} (public viewer load with ETag/cache support)
   */
  public async getPublicBySlug(slug: string): Promise<{
    invitation: InvitationSchema;
    source: 'api' | 'local';
  }> {
    if (this.isRemoteConfigured()) {
      try {
        const cachedEtag = localStorage.getItem(`${STORAGE_KEYS.etag}.${slug}`);
        const headers: HeadersInit = { Accept: 'application/json' };
        if (cachedEtag) {
          headers['If-None-Match'] = cachedEtag;
        }
        const res = await fetch(this.endpoint(`/api/invitations/${encodeURIComponent(slug)}`), {
          method: 'GET',
          headers,
        });
        if (res.status === 304) {
          return { invitation: this.loadLocalInvitation(), source: 'local' };
        }
        if (res.ok) {
          const etag = res.headers.get('ETag');
          if (etag) localStorage.setItem(`${STORAGE_KEYS.etag}.${slug}`, etag);
          const data = (await res.json()) as { data?: InvitationSchema } & InvitationSchema;
          const invitation = data.data ?? data;
          writeJson(STORAGE_KEYS.invitation, invitation);
          return { invitation, source: 'api' };
        }
      } catch {
        // Fallback to local invitation when API is unreachable
      }
    }
    return { invitation: this.loadLocalInvitation(), source: 'local' };
  }

  /**
   * GET /api/invitations/{id} (editor load)
   */
  public async getById(id: string): Promise<{
    invitation: InvitationSchema;
    source: 'api' | 'local';
  }> {
    if (this.isRemoteConfigured()) {
      try {
        const res = await fetch(this.endpoint(`/api/invitations/editor/${encodeURIComponent(id)}`), {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (res.ok) {
          const json = (await res.json()) as { data?: InvitationSchema } & InvitationSchema;
          const invitation = json.data ?? json;
          writeJson(STORAGE_KEYS.invitation, invitation);
          return { invitation, source: 'api' };
        }
      } catch {
        // Fallback to local storage
      }
    }
    return { invitation: this.loadLocalInvitation(), source: 'local' };
  }

  /**
   * PUT /api/invitations/{id} with optimistic locking (version / updated_at -> 409 Conflict)
   */
  public async saveInvitation(invitation: InvitationSchema): Promise<SaveResult> {
    const localSnapshot: InvitationSchema = {
      ...safeClone(invitation),
      updatedAt: new Date().toISOString(),
    };
    writeJson(STORAGE_KEYS.invitation, localSnapshot);

    if (!this.isRemoteConfigured() || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      this.enqueue('save_invitation', localSnapshot);
      return {
        invitation: localSnapshot,
        status: 'offline_pending',
        message: 'Guardado local en cola offline (API Laravel no configurada o sin red).',
      };
    }

    if (this.inFlight) {
      this.enqueue('save_invitation', localSnapshot);
      return { invitation: localSnapshot, status: 'offline_pending' };
    }

    this.inFlight = true;
    try {
      const res = await fetch(this.endpoint(`/api/invitations/${encodeURIComponent(invitation.id)}`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          expected_version: invitation.version,
          expected_updated_at: invitation.updatedAt,
          slug: invitation.slug,
          status: invitation.status,
          schema: localSnapshot,
        }),
      });

      if (res.status === 409) {
        const conflictData = (await res.json().catch(() => ({}))) as { message?: string };
        return {
          invitation: localSnapshot,
          status: 'conflict',
          message:
            conflictData.message ??
            'Conflicto de versión (409): otro usuario guardó cambios más recientes.',
        };
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const payload = (await res.json()) as {
        data?: InvitationSchema;
        version?: number;
        updated_at?: string;
      };
      const synced: InvitationSchema = payload.data ?? {
        ...localSnapshot,
        version: payload.version ?? invitation.version + 1,
        updatedAt: payload.updated_at ?? localSnapshot.updatedAt,
      };
      writeJson(STORAGE_KEYS.invitation, synced);
      this.clearQueueByKind('save_invitation');
      return { invitation: synced, status: 'saved' };
    } catch {
      this.enqueue('save_invitation', localSnapshot);
      return {
        invitation: localSnapshot,
        status: 'offline_pending',
        message: 'No se pudo conectar con Laravel; cambios en cola local.',
      };
    } finally {
      this.inFlight = false;
    }
  }

  public scheduleAutosave(
    invitation: InvitationSchema,
    delayMs: number,
    onStateChange: (status: SaveResult['status'], next?: InvitationSchema, message?: string) => void
  ): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    // Always mirror draft immediately in localStorage to prevent data loss
    writeJson(STORAGE_KEYS.invitation, invitation);

    this.debounceTimer = window.setTimeout(async () => {
      const result = await this.saveInvitation(invitation);
      onStateChange(result.status, result.invitation, result.message);
    }, delayMs);
  }

  public cancelAutosave(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  /**
   * POST /api/invitations/{id}/publish
   */
  public async publishInvitation(invitation: InvitationSchema): Promise<PublishResult> {
    const published: InvitationSchema = {
      ...safeClone(invitation),
      status: 'published',
      version: invitation.version + 1,
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    writeJson(STORAGE_KEYS.invitation, published);

    if (this.isRemoteConfigured()) {
      try {
        const res = await fetch(
          this.endpoint(`/api/invitations/${encodeURIComponent(invitation.id)}/publish`),
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              slug: published.slug,
              schema: published,
            }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            data?: InvitationSchema;
            public_url?: string;
          };
          const synced = data.data ?? published;
          writeJson(STORAGE_KEYS.invitation, synced);
          this.clearQueueByKind('publish_invitation');
          return {
            invitation: synced,
            publicUrl: data.public_url ?? `${window.location.origin}/?view=${synced.slug}`,
            offline: false,
          };
        }
      } catch {
        // Fallback to local publish snapshot
      }
    }

    this.enqueue('publish_invitation', published);
    return {
      invitation: published,
      publicUrl: `${window.location.origin}/?view=${published.slug}`,
      offline: true,
    };
  }

  /**
   * POST /api/invitations/{slug}/rsvp
   */
  public async submitRsvp(
    slug: string,
    payload: Omit<RsvpSubmission, 'id' | 'invitationSlug' | 'submittedAt' | 'synced'>
  ): Promise<RsvpSubmission> {
    const entry: RsvpSubmission = {
      id: `rsvp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      invitationSlug: slug,
      ...payload,
      submittedAt: new Date().toISOString(),
      synced: false,
    };

    if (this.isRemoteConfigured()) {
      try {
        const res = await fetch(
          this.endpoint(`/api/invitations/${encodeURIComponent(slug)}/rsvp`),
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              guest_name: payload.guestName,
              email: payload.email,
              attending: payload.attending,
              guests_count: payload.guestsCount,
              dietary_notes: payload.dietaryNotes,
              message: payload.message,
            }),
          }
        );
        if (res.ok) {
          entry.synced = true;
        }
      } catch {
        this.enqueue('submit_rsvp', entry);
      }
    } else {
      this.enqueue('submit_rsvp', entry);
    }

    const existing = readJson<RsvpSubmission[]>(STORAGE_KEYS.rsvps, []);
    existing.unshift(entry);
    writeJson(STORAGE_KEYS.rsvps, existing);
    return entry;
  }

  /**
   * POST /api/assets/upload (images, SVG, WebP -> public URL)
   */
  public async uploadAsset(file: File): Promise<UploadedAsset> {
    if (this.isRemoteConfigured()) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(this.endpoint('/api/assets/upload'), {
          method: 'POST',
          body: formData,
        });
        if (res.ok) {
          const data = (await res.json()) as {
            id?: string;
            url: string;
            filename?: string;
            mime_type?: string;
            size_bytes?: number;
          };
          return {
            id: data.id ?? `asset_${Date.now()}`,
            url: data.url,
            filename: data.filename ?? file.name,
            mimeType: data.mime_type ?? file.type,
            sizeBytes: data.size_bytes ?? file.size,
          };
        }
      } catch {
        // Fallback to local data URL for AI Studio preview
      }
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
      reader.readAsDataURL(file);
    });

    return {
      id: `local_asset_${Date.now()}`,
      url: dataUrl,
      filename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    };
  }

  /**
   * Flush pending offline queue when connection returns or user clicks retry.
   */
  public async flushOfflineQueue(): Promise<{ flushed: number; remaining: number }> {
    const queue = this.getOfflineQueue();
    if (!this.isRemoteConfigured() || queue.length === 0) {
      return { flushed: 0, remaining: queue.length };
    }

    let flushed = 0;
    const remaining: OfflineQueueItem[] = [];

    for (const item of queue) {
      try {
        if (item.kind === 'save_invitation') {
          const inv = item.payload as InvitationSchema;
          const res = await fetch(this.endpoint(`/api/invitations/${encodeURIComponent(inv.id)}`), {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              expected_version: inv.version,
              expected_updated_at: inv.updatedAt,
              slug: inv.slug,
              status: inv.status,
              schema: inv,
            }),
          });
          if (res.ok) {
            flushed += 1;
            continue;
          }
        } else if (item.kind === 'submit_rsvp') {
          const rsvp = item.payload as RsvpSubmission;
          const res = await fetch(
            this.endpoint(`/api/invitations/${encodeURIComponent(rsvp.invitationSlug)}/rsvp`),
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                guest_name: rsvp.guestName,
                email: rsvp.email,
                attending: rsvp.attending,
                guests_count: rsvp.guestsCount,
                dietary_notes: rsvp.dietaryNotes,
                message: rsvp.message,
              }),
            }
          );
          if (res.ok) {
            flushed += 1;
            continue;
          }
        } else {
          const inv = item.payload as InvitationSchema;
          const res = await fetch(
            this.endpoint(`/api/invitations/${encodeURIComponent(inv.id)}/publish`),
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({ slug: inv.slug, schema: inv }),
            }
          );
          if (res.ok) {
            flushed += 1;
            continue;
          }
        }
        remaining.push(item);
      } catch {
        remaining.push(item);
      }
    }

    writeJson(STORAGE_KEYS.queue, remaining);
    return { flushed, remaining: remaining.length };
  }

  public resetToDefault(): InvitationSchema {
    const seed = safeClone(DEFAULT_INVITATION);
    writeJson(STORAGE_KEYS.invitation, seed);
    this.clearQueueByKind('save_invitation');
    return seed;
  }
  public async uploadMedia(file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/interactive-media', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return { url: res.data?.url || '' };
  }
}

export const invitationApi = new InvitationApiClient();
