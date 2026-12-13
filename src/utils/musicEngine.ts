export interface MusicTrackMeta {
  id: string;
  title: string;
  titleUr: string;
  category: string;
  categoryUr: string;
  url: string;
  accent: string;
}

export const MUSIC_TRACKS: MusicTrackMeta[] = [
  {
    id: 'happy-playful',
    title: 'Sunny Hopscotch',
    titleUr: 'خوشگوار دھوپ',
    category: 'Happy & Playful',
    categoryUr: 'خوشگوار اور شرارتی',
    url: '/audio/happy-playful.m4a',
    accent: '#F59E0B',
  },
  {
    id: 'magical-fantasy',
    title: 'Starlight Castle',
    titleUr: 'ستاروں بھرا محل',
    category: 'Magical Fantasy',
    categoryUr: 'جادوئی فینٹسی',
    url: '/audio/magical-fantasy.m4a',
    accent: '#8B5CF6',
  },
  {
    id: 'princess-fairy',
    title: 'Glass Slipper Waltz',
    titleUr: 'پریوں کا رقص',
    category: 'Princess & Fairy',
    categoryUr: 'شہزادی اور پری',
    url: '/audio/princess-fairy.m4a',
    accent: '#EC4899',
  },
  {
    id: 'cute-animals',
    title: 'Little Paws Parade',
    titleUr: 'ننھے جانوروں کی پریڈ',
    category: 'Cute Animals',
    categoryUr: 'پیارے جانور',
    url: '/audio/cute-animals.m4a',
    accent: '#10B981',
  },
  {
    id: 'nature-adventure',
    title: 'Whispering Meadow',
    titleUr: 'سبز وادی کی سیر',
    category: 'Nature & Adventure',
    categoryUr: 'فطرت اور مہم',
    url: '/audio/nature-adventure.m4a',
    accent: '#22C55E',
  },
  {
    id: 'relaxing-piano',
    title: 'Afternoon Sunbeams',
    titleUr: 'پُرسکون پیانو دھن',
    category: 'Relaxing Piano',
    categoryUr: 'پُرسکون پیانو',
    url: '/audio/relaxing-piano.m4a',
    accent: '#0EA5E9',
  },
  {
    id: 'cartoon-fun',
    title: 'Bouncy Rainbow Town',
    titleUr: 'قوسِ قزح نگر',
    category: 'Cartoon Fun',
    categoryUr: 'کارٹون تفریح',
    url: '/audio/cartoon-fun.m4a',
    accent: '#EF4444',
  },
  {
    id: 'dreamy-lullaby',
    title: 'Moonbeam Cradle',
    titleUr: 'چاندنی لوری',
    category: 'Dreamy Lullaby',
    categoryUr: 'خوابناک لوری',
    url: '/audio/dreamy-lullaby.m4a',
    accent: '#6366F1',
  },
  {
    id: 'tropical-ocean',
    title: 'Coral Lagoon Breeze',
    titleUr: 'سمندری جھیل کی لہر',
    category: 'Tropical & Ocean',
    categoryUr: 'سمندری لہر',
    url: '/audio/tropical-ocean.m4a',
    accent: '#06B6D4',
  },
  {
    id: 'whimsical-adventure',
    title: 'Sky Balloon Voyage',
    titleUr: 'آسمانی غبارے کا سفر',
    category: 'Whimsical Adventure',
    categoryUr: 'تصوراتی سفر',
    url: '/audio/whimsical-adventure.m4a',
    accent: '#D97706',
  },
];

const TRACK_BY_ID = new Map(MUSIC_TRACKS.map((t) => [t.id, t]));
const ROTATION_STORAGE_KEY = 'prismart_music_rotation_v1';
const CROSSFADE_SECONDS = 1.5;
const MAX_MUSIC_GAIN = 0.42; // Gentle child-safe ceiling

interface RotationState {
  queue: string[];
  lastTrackId: string | null;
  currentTrackId: string;
  cycleIndex: number;
}

interface ActiveDeck {
  trackId: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export interface MusicSnapshot {
  enabled: boolean;
  volume: number;
  currentTrack: MusicTrackMeta;
  cyclePosition: number;
  totalTracks: number;
  isPlaying: boolean;
}

function shuffleIds(ids: string[], avoidFirstId?: string | null): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidFirstId && arr.length > 1 && arr[0] === avoidFirstId) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}

class MusicEngine {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private activeDeck: ActiveDeck | null = null;
  private fadingDeck: ActiveDeck | null = null;
  private cleanupTimer: number | null = null;

  private enabled = true;
  private volume = 0.55;
  private autoRotation = true;
  private isPlaying = false;
  private pausedByBackground = false;
  private initialized = false;
  private transitionToken = 0;
  private gestureHookAttached = false;

  private rotation: RotationState = {
    queue: [],
    lastTrackId: null,
    currentTrackId: MUSIC_TRACKS[0].id,
    cycleIndex: 1,
  };

  private listeners = new Set<(snap: MusicSnapshot) => void>();

  private loadRotationState(): RotationState {
    const allIds = MUSIC_TRACKS.map((t) => t.id);
    try {
      const raw = localStorage.getItem(ROTATION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<RotationState>;
        const validQueue = Array.isArray(parsed.queue)
          ? parsed.queue.filter((id) => TRACK_BY_ID.has(id))
          : [];
        const validLast = parsed.lastTrackId && TRACK_BY_ID.has(parsed.lastTrackId) ? parsed.lastTrackId : null;
        return {
          queue: validQueue,
          lastTrackId: validLast,
          currentTrackId:
            parsed.currentTrackId && TRACK_BY_ID.has(parsed.currentTrackId)
              ? parsed.currentTrackId
              : allIds[0],
          cycleIndex: typeof parsed.cycleIndex === 'number' ? parsed.cycleIndex : 1,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return {
      queue: shuffleIds(allIds),
      lastTrackId: null,
      currentTrackId: allIds[0],
      cycleIndex: 1,
    };
  }

  private saveRotationState(): void {
    try {
      localStorage.setItem(ROTATION_STORAGE_KEY, JSON.stringify(this.rotation));
    } catch {
      // Ignore storage errors
    }
  }

  private pickNextTrackFromCycle(avoidId: string | null): string {
    const allIds = MUSIC_TRACKS.map((t) => t.id);
    if (this.rotation.queue.length === 0) {
      // Complete cycle played -> shuffle complete playlist, avoiding repeating previous track first
      this.rotation.queue = shuffleIds(allIds, avoidId);
      this.rotation.cycleIndex = 0;
    }

    let candidates = this.rotation.queue.filter((id) => id !== avoidId);
    if (candidates.length === 0) {
      // Only 1 track left and it happened to match avoidId -> start fresh shuffled cycle
      this.rotation.queue = shuffleIds(allIds, avoidId);
      this.rotation.cycleIndex = 0;
      candidates = this.rotation.queue.filter((id) => id !== avoidId);
    }

    const pickIdx = Math.floor(Math.random() * candidates.length);
    const chosenId = candidates[pickIdx];
    this.rotation.queue = this.rotation.queue.filter((id) => id !== chosenId);
    this.rotation.lastTrackId = chosenId;
    this.rotation.currentTrackId = chosenId;
    this.rotation.cycleIndex = allIds.length - this.rotation.queue.length;
    this.saveRotationState();
    return chosenId;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private attachGestureUnlock(): void {
    if (this.gestureHookAttached || typeof window === 'undefined') return;
    this.gestureHookAttached = true;
    const unlock = () => {
      if (!this.enabled || document.hidden) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      ctx.resume().then(() => {
        if (this.enabled && !this.activeDeck && !document.hidden) {
          this.playTrack(this.rotation.currentTrackId, false);
        }
      }).catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  public initSession(opts: { enabled: boolean; volume: number; autoRotation?: boolean }): void {
    this.enabled = opts.enabled;
    this.volume = Math.max(0, Math.min(1, opts.volume));
    if (typeof opts.autoRotation === 'boolean') {
      this.autoRotation = opts.autoRotation;
    }
    if (!this.initialized) {
      this.initialized = true;
      this.rotation = this.loadRotationState();
      // Select fresh track on app launch, avoiding repeating the last session's track
      this.pickNextTrackFromCycle(this.rotation.lastTrackId);
      this.attachGestureUnlock();
    }

    if (this.enabled && !document.hidden) {
      this.startCurrentIfPermitted();
    } else if (!this.enabled) {
      this.stopPlayback(0.25);
    }
    this.emit();
  }

  public updatePreferences(opts: { enabled: boolean; volume: number; autoRotation?: boolean }): void {
    const prevEnabled = this.enabled;
    const clampedVol = Math.max(0, Math.min(1, opts.volume));
    this.enabled = opts.enabled;
    this.volume = clampedVol;
    if (typeof opts.autoRotation === 'boolean') {
      this.autoRotation = opts.autoRotation;
    }

    if (!this.initialized) {
      this.initSession({ enabled: this.enabled, volume: this.volume, autoRotation: this.autoRotation });
      return;
    }

    if (!this.enabled) {
      this.pausedByBackground = false;
      this.stopPlayback(0.35);
    } else if (!prevEnabled) {
      if (!document.hidden) {
        this.playTrack(this.rotation.currentTrackId, false);
      }
    } else if (this.activeDeck && this.ctx) {
      const now = this.ctx.currentTime;
      this.activeDeck.gain.gain.setTargetAtTime(this.volume * MAX_MUSIC_GAIN, now, 0.06);
    }
    this.emit();
  }

  /**
   * Called ONLY when a new coloring picture opens or the user taps Next Track.
   * Never resets on region fill, zoom, color select, undo, or hint.
   */
  public rotateToNextTrack(manual = false): MusicTrackMeta {
    if (!this.initialized) {
      this.rotation = this.loadRotationState();
      this.initialized = true;
    }
    if (!manual && !this.autoRotation) {
      return TRACK_BY_ID.get(this.rotation.currentTrackId) || MUSIC_TRACKS[0];
    }
    const nextId = this.pickNextTrackFromCycle(this.rotation.currentTrackId);
    if (this.enabled && !document.hidden) {
      this.playTrack(nextId, true);
    }
    this.emit();
    return TRACK_BY_ID.get(nextId) || MUSIC_TRACKS[0];
  }

  public handleBackgroundChange(isBackground: boolean): void {
    if (!this.ctx) return;
    if (isBackground) {
      if (this.isPlaying && this.activeDeck) {
        this.pausedByBackground = true;
        const now = this.ctx.currentTime;
        this.activeDeck.gain.gain.cancelScheduledValues(now);
        this.activeDeck.gain.gain.setValueAtTime(this.activeDeck.gain.gain.value, now);
        this.activeDeck.gain.gain.linearRampToValueAtTime(0, now + 0.25);
        window.setTimeout(() => {
          if (this.pausedByBackground && this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        }, 280);
        this.isPlaying = false;
        this.emit();
      }
    } else if (this.enabled && this.pausedByBackground) {
      this.pausedByBackground = false;
      this.ctx
        .resume()
        .then(() => {
          if (!this.enabled || document.hidden) return;
          if (this.activeDeck && this.ctx) {
            const now = this.ctx.currentTime;
            this.activeDeck.gain.gain.cancelScheduledValues(now);
            this.activeDeck.gain.gain.setValueAtTime(0, now);
            this.activeDeck.gain.gain.linearRampToValueAtTime(this.volume * MAX_MUSIC_GAIN, now + 0.9);
            this.isPlaying = true;
            this.emit();
          } else {
            this.playTrack(this.rotation.currentTrackId, false);
          }
        })
        .catch(() => {});
    }
  }

  private startCurrentIfPermitted(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'running') {
      if (!this.activeDeck) {
        this.playTrack(this.rotation.currentTrackId, false);
      }
    } else {
      ctx
        .resume()
        .then(() => {
          if (this.enabled && !this.activeDeck && !document.hidden) {
            this.playTrack(this.rotation.currentTrackId, false);
          }
        })
        .catch(() => {
          // Android / browser autoplay blocked until first tap — gesture hook will start it cleanly
        });
    }
  }

  private async loadTrackBuffer(trackId: string, ctx: AudioContext): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(trackId);
    if (cached) return cached;

    const meta = TRACK_BY_ID.get(trackId);
    if (!meta) return null;

    try {
      const res = await fetch(meta.url);
      if (!res.ok) throw new Error('Audio asset unavailable');
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      // Keep max 3 decoded AudioBuffers cached in RAM for low memory footprint on 4GB Android
      if (this.bufferCache.size >= 3) {
        const oldestKey = this.bufferCache.keys().next().value;
        if (oldestKey) this.bufferCache.delete(oldestKey);
      }
      this.bufferCache.set(trackId, decoded);
      return decoded;
    } catch {
      return null;
    }
  }

  private clearFadingDeck(): void {
    if (this.cleanupTimer !== null) {
      clearTimeout(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    if (this.fadingDeck) {
      try {
        this.fadingDeck.source.stop();
        this.fadingDeck.source.disconnect();
        this.fadingDeck.gain.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
      this.fadingDeck = null;
    }
  }

  private async playTrack(trackId: string, crossfade: boolean): Promise<void> {
    if (!this.enabled || document.hidden) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const token = ++this.transitionToken;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    const buffer = await this.loadTrackBuffer(trackId, ctx);
    if (!buffer || token !== this.transitionToken || !this.enabled || document.hidden) {
      return;
    }

    // Prevent overlapping tracks: clear any prior fading deck before starting new crossfade
    this.clearFadingDeck();

    const now = ctx.currentTime;
    const targetGain = this.volume * MAX_MUSIC_GAIN;
    const fadeDuration = crossfade && this.activeDeck ? CROSSFADE_SECONDS : 0.8;

    if (this.activeDeck) {
      const outgoing = this.activeDeck;
      this.fadingDeck = outgoing;
      this.activeDeck = null;
      outgoing.gain.gain.cancelScheduledValues(now);
      outgoing.gain.gain.setValueAtTime(outgoing.gain.gain.value, now);
      outgoing.gain.gain.linearRampToValueAtTime(0, now + fadeDuration);

      this.cleanupTimer = window.setTimeout(() => {
        this.clearFadingDeck();
      }, (fadeDuration + 0.12) * 1000);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(targetGain, now + fadeDuration);

    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);

    this.activeDeck = { trackId, source, gain };
    this.isPlaying = true;
    this.emit();
  }

  private stopPlayback(fadeSec: number): void {
    this.transitionToken++;
    this.clearFadingDeck();
    if (this.activeDeck && this.ctx) {
      const outgoing = this.activeDeck;
      this.fadingDeck = outgoing;
      this.activeDeck = null;
      const now = this.ctx.currentTime;
      outgoing.gain.gain.cancelScheduledValues(now);
      outgoing.gain.gain.setValueAtTime(outgoing.gain.gain.value, now);
      outgoing.gain.gain.linearRampToValueAtTime(0, now + fadeSec);
      this.cleanupTimer = window.setTimeout(() => {
        this.clearFadingDeck();
      }, (fadeSec + 0.1) * 1000);
    }
    this.isPlaying = false;
    this.emit();
  }

  public getSnapshot(): MusicSnapshot {
    const track = TRACK_BY_ID.get(this.rotation.currentTrackId) || MUSIC_TRACKS[0];
    return {
      enabled: this.enabled,
      volume: this.volume,
      currentTrack: track,
      cyclePosition: Math.max(1, Math.min(MUSIC_TRACKS.length, this.rotation.cycleIndex)),
      totalTracks: MUSIC_TRACKS.length,
      isPlaying: this.isPlaying,
    };
  }

  public subscribe(listener: (snap: MusicSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }
}

export const musicEngine = new MusicEngine();
