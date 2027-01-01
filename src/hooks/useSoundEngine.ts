import { useEffect, useRef, useCallback } from 'react';
import { SoundType } from '../types';

export function useSoundEngine(activeSound: SoundType, volume: number) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const noiseNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const filterNodeRef = useRef<BiquadFilterNode | null>(null);
  const lfoNodeRef = useRef<OscillatorNode | null>(null);

  const initContext = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const stopSound = useCallback(() => {
    if (noiseNodeRef.current) {
      try {
        noiseNodeRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
      noiseNodeRef.current.disconnect();
      noiseNodeRef.current = null;
    }
    if (lfoNodeRef.current) {
      try {
        lfoNodeRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
      lfoNodeRef.current.disconnect();
      lfoNodeRef.current = null;
    }
    if (filterNodeRef.current) {
      filterNodeRef.current.disconnect();
      filterNodeRef.current = null;
    }
  }, []);

  const createWhiteNoiseBuffer = (ctx: AudioContext) => {
    const bufferSize = 2 * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    return buffer;
  };

  // True Paul Kellet pink noise filter
  const createPinkNoiseBuffer = (ctx: AudioContext) => {
    const bufferSize = 3 * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  };

  // Deep warm Brownian noise
  const createBrownNoiseBuffer = (ctx: AudioContext) => {
    const bufferSize = 3 * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 3.0;
    }
    return buffer;
  };

  // Cozy fireplace buffer: warm rumble + gentle sparse crackle pops
  const createCampfireBuffer = (ctx: AudioContext) => {
    const bufferSize = 4 * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let lastOut = 0;
    let crackleDecay = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.015 * white) / 1.015;
      let sample = lastOut * 2.1;
      if (Math.random() < 0.00055) {
        crackleDecay = (Math.random() * 0.6 + 0.3) * (Math.random() > 0.5 ? 1 : -1);
      }
      sample += crackleDecay;
      crackleDecay *= 0.992;
      output[i] = Math.max(-0.95, Math.min(0.95, sample));
    }
    return buffer;
  };

  const playSound = useCallback(
    (type: SoundType, vol: number) => {
      try {
        const ctx = initContext();
        stopSound();
        if (type === 'off') return;

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(vol * 0.3, ctx.currentTime);
        gainNodeRef.current = gainNode;

        const noiseNode = ctx.createBufferSource();
        noiseNode.loop = true;
        noiseNodeRef.current = noiseNode;

        if (type === 'rain') {
          noiseNode.buffer = createWhiteNoiseBuffer(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(900, ctx.currentTime);
          filterNodeRef.current = filter;
          noiseNode.connect(filter);
          filter.connect(gainNode);
        } else if (type === 'ocean') {
          noiseNode.buffer = createPinkNoiseBuffer(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(420, ctx.currentTime);
          filterNodeRef.current = filter;

          const lfo = ctx.createOscillator();
          lfo.frequency.setValueAtTime(0.1, ctx.currentTime);
          const lfoGain = ctx.createGain();
          lfoGain.gain.setValueAtTime(280, ctx.currentTime);

          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          lfo.start();
          lfoNodeRef.current = lfo;

          noiseNode.connect(filter);
          filter.connect(gainNode);
        } else if (type === 'pink') {
          noiseNode.buffer = createPinkNoiseBuffer(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1400, ctx.currentTime);
          filterNodeRef.current = filter;
          noiseNode.connect(filter);
          filter.connect(gainNode);
        } else if (type === 'brown') {
          noiseNode.buffer = createBrownNoiseBuffer(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(360, ctx.currentTime);
          filterNodeRef.current = filter;
          noiseNode.connect(filter);
          filter.connect(gainNode);
        } else if (type === 'wind') {
          noiseNode.buffer = createPinkNoiseBuffer(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(520, ctx.currentTime);
          filter.Q.setValueAtTime(1.8, ctx.currentTime);
          filterNodeRef.current = filter;

          const lfo = ctx.createOscillator();
          lfo.frequency.setValueAtTime(0.08, ctx.currentTime);
          const lfoGain = ctx.createGain();
          lfoGain.gain.setValueAtTime(260, ctx.currentTime);

          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          lfo.start();
          lfoNodeRef.current = lfo;

          noiseNode.connect(filter);
          filter.connect(gainNode);
        } else if (type === 'campfire') {
          noiseNode.buffer = createCampfireBuffer(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1600, ctx.currentTime);
          filterNodeRef.current = filter;
          noiseNode.connect(filter);
          filter.connect(gainNode);
        }

        gainNode.connect(ctx.destination);
        noiseNode.start();
      } catch (err) {
        console.warn('Sound playback unavailable:', err);
      }
    },
    [initContext, stopSound]
  );

  // Play Pomodoro finished chime
  const playPomodoroChime = useCallback(() => {
    try {
      const ctx = initContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.3); // E5

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch (e) {
      console.warn('Audio playback error', e);
    }
  }, [initContext]);

  // Play Countdown finished chord chime
  const playCountdownChime = useCallback(() => {
    try {
      const ctx = initContext();
      const now = ctx.currentTime;

      const playNote = (freq: number, startTime: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.35, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      playNote(659.25, now, 0.4); // E5
      playNote(783.99, now + 0.2, 0.4); // G5
      playNote(1046.5, now + 0.4, 0.8); // C6
    } catch (e) {
      console.warn('Audio playback error', e);
    }
  }, [initContext]);

  // Soft single bell for hourly chime
  const playHourlyChime = useCallback(() => {
    try {
      const ctx = initContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.6);
    } catch (e) {
      console.warn('Hourly chime error', e);
    }
  }, [initContext]);

  // Gentle rising wake alarm chime
  const playAlarmChime = useCallback(() => {
    try {
      const ctx = initContext();
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880]; // A major arpeggio
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.28;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.28, start + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.15);
      });
    } catch (e) {
      console.warn('Alarm chime error', e);
    }
  }, [initContext]);

  useEffect(() => {
    if (activeSound !== 'off') {
      playSound(activeSound, volume);
    } else {
      stopSound();
    }
    return () => {
      stopSound();
    };
    // Intentionally only restart graph when activeSound changes; volume updates smoothly below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSound]);

  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setValueAtTime(volume * 0.3, audioCtxRef.current.currentTime);
    }
  }, [volume]);

  return {
    playPomodoroChime,
    playCountdownChime,
    playHourlyChime,
    playAlarmChime,
  };
}
