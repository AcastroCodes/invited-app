import { useEffect, useRef, useState } from 'react';
import { Music, Play, Plus, Square, Star, Trash2, Upload } from 'lucide-react';
import { ambientAudio } from '../lib/actions';
import { invitationApi } from '../lib/apiClient';
import { formatSecondsMmSs, resolveThemeAudioTracks } from '../lib/audioEngine';
import type { AudioTrack, ThemeConfig } from '../types/invitation';

interface AudioLibrarySectionProps {
  theme: ThemeConfig;
  onUpdateTheme: (patch: Partial<ThemeConfig>) => void;
}

export function AudioLibrarySection({ theme, onUpdateTheme }: AudioLibrarySectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetIdRef = useRef<string | null>(null);
  const previewRef = useRef<HTMLAudioElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);

  const tracks = resolveThemeAudioTracks(theme);
  const activeGlobalId = theme.globalAudioTrackId ?? tracks[0]?.id;

  useEffect(() => {
    return () => {
      previewRef.current?.pause();
    };
  }, []);

  const syncTracks = (nextTracks: AudioTrack[], nextGlobalId?: string) => {
    const resolvedGlobalId =
      nextGlobalId && nextTracks.some((t) => t.id === nextGlobalId)
        ? nextGlobalId
        : nextTracks[0]?.id;
    const globalTrack = nextTracks.find((t) => t.id === resolvedGlobalId);
    onUpdateTheme({
      audioTracks: nextTracks,
      globalAudioTrackId: resolvedGlobalId,
      audioUrl: globalTrack?.url ?? '',
      audioTitle: globalTrack?.title ?? '',
      audioVolume: globalTrack?.volume ?? 60,
      audioLoop: globalTrack?.loop ?? true,
    });
  };

  const handleUploadFile = async (file: File) => {
    setUploading(true);
    try {
      const asset = await invitationApi.uploadAsset(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      if (replaceTargetIdRef.current) {
        const targetId = replaceTargetIdRef.current;
        const next = tracks.map((t) =>
          t.id === targetId ? { ...t, url: asset.url, title: t.title || cleanName } : t
        );
        syncTracks(next, activeGlobalId);
      } else {
        const nextTrack: AudioTrack = {
          id: `trk_${Date.now().toString(36)}`,
          title: cleanName || `Pista ${tracks.length + 1}`,
          url: asset.url,
          volume: 60,
          loop: true,
          startAtSec: 0,
        };
        const next = [...tracks, nextTrack];
        onUpdateTheme({ ambientAudioEnabled: true });
        syncTracks(next, activeGlobalId ?? nextTrack.id);
      }
    } finally {
      replaceTargetIdRef.current = null;
      setUploading(false);
    }
  };

  const handleAddUrlTrack = () => {
    const nextTrack: AudioTrack = {
      id: `trk_${Date.now().toString(36)}`,
      title: `Pista ${tracks.length + 1}`,
      url: '',
      volume: 60,
      loop: true,
      startAtSec: 0,
    };
    syncTracks([...tracks, nextTrack], activeGlobalId ?? nextTrack.id);
  };

  const handleUpdateTrack = (id: string, patch: Partial<AudioTrack>) => {
    const next = tracks.map((t) => (t.id === id ? { ...t, ...patch } : t));
    syncTracks(next, activeGlobalId);
    if (playingTrackId === id && patch.volume !== undefined && previewRef.current) {
      previewRef.current.volume = Math.max(0, Math.min(1, patch.volume / 100));
    }
  };

  const handleDeleteTrack = (id: string) => {
    if (playingTrackId === id) {
      previewRef.current?.pause();
      setPlayingTrackId(null);
    }
    const next = tracks.filter((t) => t.id !== id);
    const nextGlobal = id === activeGlobalId ? next[0]?.id : activeGlobalId;
    syncTracks(next, nextGlobal);
  };

  const handleTogglePreview = (track: AudioTrack) => {
    const audio = previewRef.current;
    if (!track.url.trim()) {
      ambientAudio.unlockAndPlay(true);
      return;
    }
    if (!audio) return;
    if (playingTrackId === track.id) {
      audio.pause();
      setPlayingTrackId(null);
      return;
    }
    audio.src = track.url;
    audio.loop = track.loop;
    audio.volume = Math.max(0, Math.min(1, track.volume / 100));
    const startSec = Math.max(0, track.startAtSec ?? 0);
    const seek = () => {
      try {
        audio.currentTime = startSec;
      } catch {
        // Ignore seek errors
      }
    };
    if (audio.readyState >= 1) {
      seek();
    } else {
      audio.addEventListener('loadedmetadata', seek, { once: true });
    }
    void audio
      .play()
      .then(() => setPlayingTrackId(track.id))
      .catch(() => setPlayingTrackId(null));
  };

  return (
    <div className="space-y-3 pt-3 border-t border-[#d9c078]/12">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-[#d9c078] flex items-center gap-1.5">
          <Music className="w-3.5 h-3.5" />
          Música de fondo ({tracks.length})
        </p>
        <button
          type="button"
          onClick={handleAddUrlTrack}
          className="text-[10px] text-[#ebd798] hover:underline flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Por URL
        </button>
      </div>

      <label className="flex items-center gap-2 text-[11px] text-[#d6cbb0] cursor-pointer">
        <input
          type="checkbox"
          checked={theme.ambientAudioEnabled}
          onChange={(e) => onUpdateTheme({ ambientAudioEnabled: e.target.checked })}
          className="accent-[#d9c078]"
        />
        Activar música al abrir la invitación
      </label>

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.ogg,.wav"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleUploadFile(file);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => {
          replaceTargetIdRef.current = null;
          fileInputRef.current?.click();
        }}
        className="w-full h-9 rounded border border-[#d9c078]/35 text-[#ebd798] hover:bg-[#d9c078]/10 flex items-center justify-center gap-2 transition-colors text-[11px] cursor-pointer"
      >
        <Upload className="w-3.5 h-3.5" />
        {uploading ? 'Subiendo audio...' : 'Agregar archivo (MP3 / M4A / OGG)'}
      </button>

      {tracks.length === 0 ? (
        <div className="rounded border border-dashed border-[#d9c078]/20 bg-[#0c1110]/70 p-3 space-y-2 text-center">
          <p className="text-[10px] text-[#8fa29b] leading-relaxed">
            Sube o agrega una o varias canciones. La pista marcada como <span className="text-[#ebd798]">Global</span> suena en toda la invitación; puedes cambiarla o silenciarla en cada escena desde <span className="text-[#ebd798]">Cámara</span>.
          </p>
          <button
            type="button"
            onClick={() => ambientAudio.unlockAndPlay(true)}
            className="h-7 px-3 rounded border border-[#d9c078]/25 text-[10px] text-[#ebd798] hover:bg-[#d9c078]/10 cursor-pointer"
          >
            Probar timbre de apertura
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {tracks.map((track) => {
            const isGlobal = track.id === activeGlobalId;
            const isPlaying = playingTrackId === track.id;
            return (
              <div
                key={track.id}
                className={`p-2.5 rounded-md border space-y-2 ${
                  isGlobal
                    ? 'border-[#d9c078]/50 bg-[#d9c078]/[0.06]'
                    : 'border-[#d9c078]/15 bg-[#0c1110]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => syncTracks(tracks, track.id)}
                    title={isGlobal ? 'Pista global predeterminada' : 'Marcar como pista global'}
                    aria-label="Marcar como pista global"
                    className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                      isGlobal ? 'text-[#ebd798]' : 'text-[#6c7e77] hover:text-[#d9c078]'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${isGlobal ? 'fill-[#ebd798]' : ''}`} />
                  </button>
                  <input
                    type="text"
                    value={track.title}
                    onChange={(e) => handleUpdateTrack(track.id, { title: e.target.value })}
                    placeholder="Nombre de la canción"
                    className="flex-1 min-w-0 h-7 px-2 rounded bg-[#121917] border border-[#d9c078]/16 text-[11px] text-[#f4efe2]"
                  />
                  <button
                    type="button"
                    onClick={() => handleTogglePreview(track)}
                    title={isPlaying ? 'Detener prueba' : 'Probar pista'}
                    aria-label={isPlaying ? 'Detener prueba' : 'Probar pista'}
                    className="w-7 h-7 rounded border border-[#d9c078]/25 text-[#ebd798] hover:bg-[#d9c078]/15 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    {isPlaying ? <Square className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTrack(track.id)}
                    aria-label="Eliminar pista"
                    className="p-1 text-[#8fa29b] hover:text-rose-300 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="url"
                    value={track.url}
                    onChange={(e) => handleUpdateTrack(track.id, { url: e.target.value })}
                    placeholder="https://.../cancion.mp3"
                    className="flex-1 min-w-0 h-7 px-2 rounded bg-[#121917] border border-[#d9c078]/14 text-[10px] text-[#f4efe2]"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => {
                      replaceTargetIdRef.current = track.id;
                      fileInputRef.current?.click();
                    }}
                    className="h-7 px-2 rounded border border-[#d9c078]/20 text-[10px] text-[#c8b377] hover:text-[#ebd798] shrink-0 cursor-pointer"
                    title="Reemplazar con archivo local"
                  >
                    Subir
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <label className="space-y-0.5">
                    <span className="text-[#9eb0a9] flex justify-between">
                      <span>Inicio (seg)</span>
                      <span className="font-mono text-[#c8b377] tabular-nums">
                        {formatSecondsMmSs(track.startAtSec)}
                      </span>
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={600}
                      value={track.startAtSec ?? 0}
                      onChange={(e) =>
                        handleUpdateTrack(track.id, {
                          startAtSec: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-7 px-2 rounded bg-[#121917] border border-[#d9c078]/14 text-[#f4efe2] font-mono tabular-nums"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[#9eb0a9] flex justify-between">
                      <span>Volumen</span>
                      <span className="font-mono text-[#ebd798] tabular-nums">{track.volume}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={track.volume}
                      onChange={(e) =>
                        handleUpdateTrack(track.id, { volume: Number(e.target.value) })
                      }
                      className="w-full accent-[#d9c078] mt-1.5 cursor-pointer"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#c8b377]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={track.loop}
                      onChange={(e) => handleUpdateTrack(track.id, { loop: e.target.checked })}
                      className="accent-[#d9c078]"
                    />
                    Bucle
                  </label>
                  {isGlobal && <span className="text-[#ebd798] font-medium">Global</span>}
                </div>
              </div>
            );
          })}
          <p className="text-[10px] text-[#7f938c] leading-snug">
            Para asignar otra canción o silenciar una página específica, selecciónala y abre la pestaña <span className="text-[#c8b377]">Cámara</span>.
          </p>
        </div>
      )}

      <audio
        ref={previewRef}
        onEnded={() => setPlayingTrackId(null)}
        className="hidden"
      />
    </div>
  );
}
