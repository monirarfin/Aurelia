import { useEffect, useRef, useState } from 'react';
import { Heart, Pause, Play, Trash2 } from 'lucide-react';
import type { TimelinePost } from '../types';

interface VoiceTimelineCardProps {
  post: TimelinePost;
  canDelete?: boolean;
  deleteLabel?: string;
  onLike?: (post: TimelinePost) => void;
  onDelete?: (post: TimelinePost) => void;
}

export function VoiceTimelineCard({
  post,
  canDelete = false,
  deleteLabel = 'Delete',
  onLike,
  onDelete,
}: VoiceTimelineCardProps) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [liked, setLiked] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const synthCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (synthTimerRef.current) window.clearInterval(synthTimerRef.current);
      if (synthCtxRef.current && synthCtxRef.current.state !== 'closed') {
        void synthCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const stopPlayback = () => {
    audioRef.current?.pause();
    if (synthTimerRef.current) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (synthCtxRef.current && synthCtxRef.current.state !== 'closed') {
      void synthCtxRef.current.close().catch(() => {});
      synthCtxRef.current = null;
    }
    setPlaying(false);
  };

  const playSyntheticPreview = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      synthCtxRef.current = ctx;

      const baseNotes = post.audioUrl.endsWith('1')
        ? [261.63, 329.63, 392.0, 523.25]
        : post.audioUrl.endsWith('2')
          ? [293.66, 369.99, 440.0, 587.33]
          : post.audioUrl.endsWith('3')
            ? [246.94, 311.13, 392.0, 493.88]
            : [220.0, 277.18, 329.63, 440.0];

      const now = ctx.currentTime;
      baseNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.45);
        gain.gain.setValueAtTime(0.001, now + idx * 0.45);
        gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.45 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.45 + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.45);
        osc.stop(now + idx * 0.45 + 1.15);
      });
    } catch {
      // Fallback visual progress if Web Audio blocked
    }

    const totalMs = Math.max(2500, Math.min(post.durationSeconds, 6) * 1000);
    const start = Date.now();
    setPlaying(true);
    synthTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        setProgress(0);
        stopPlayback();
      }
    }, 80);
  };

  const togglePlay = () => {
    if (playing) {
      stopPlayback();
      return;
    }

    if (post.audioUrl.startsWith('synth:')) {
      playSyntheticPreview();
      return;
    }

    if (!audioRef.current) {
      const audio = new Audio(post.audioUrl);
      audioRef.current = audio;
      audio.ontimeupdate = () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setProgress((audio.currentTime / audio.duration) * 100);
        }
      };
      audio.onended = () => {
        setPlaying(false);
        setProgress(0);
      };
      audio.onerror = () => {
        setPlaying(false);
      };
    }

    setPlaying(true);
    void audioRef.current.play().catch(() => {
      setPlaying(false);
    });
  };

  const formatSecs = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = Math.round(secs % 60);
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <article className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={post.authorAvatar || '/src/assets/images/host_aria_portrait_1797090795562.jpg'}
            alt={post.authorName}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{post.authorName}</p>
            <p className="text-xs text-[var(--text-muted)] font-mono-num">
              {formatSecs(post.durationSeconds)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={liked}
            onClick={() => {
              if (!liked && onLike) {
                setLiked(true);
                onLike(post);
              }
            }}
            className={`min-h-[38px] px-3 rounded-xl border border-[var(--border-hairline)] text-xs font-mono-num inline-flex items-center gap-1.5 transition-colors ${
              liked
                ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
            <span>{post.likesCount + (liked && post.id.startsWith('sample_') ? 1 : 0)}</span>
          </button>

          {canDelete && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(post)}
              aria-label={deleteLabel}
              title={deleteLabel}
              className="min-h-[38px] min-w-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {post.caption && (
        <p className="text-sm text-[var(--text-primary)] leading-relaxed">{post.caption}</p>
      )}

      {/* Playable Voice Note Strip */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={togglePlay}
          className="min-h-[44px] min-w-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity"
          aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        >
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="flex-1 h-2 rounded-full bg-black/30 overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </article>
  );
}
