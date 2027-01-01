import React, { useState } from 'react';
import { useAmbient } from '../../context/AmbientContext';
import {
  ALL_FONTS,
  DEFAULT_STATE,
  FREE_THEMES,
  PREMIUM_THEMES,
  SOLID_THEMES,
  WORLD_CITIES_OPTIONS,
} from '../../constants';
import { AmbientState, BreathingPattern, ClockStyle, DateFormatMode, FontId, ProgressScope, Quote, ScreensaverColorMode, ScreensaverSize, ThemeId } from '../../types';
import { AdSenseBanner } from '../AdSense/AdSenseBanner';
import { AmbientColorPicker } from '../UI/AmbientColorPicker';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { CheckCircle2, Download, HelpCircle, Mail, Shield, Sparkles, Upload } from 'lucide-react';


export const SettingsModal: React.FC = () => {
  const {
    state,
    updateState,
    setTheme,
    setFont,
    setNightstandMode,
    resetDefaults,
    activeModal,
    closeModal,
    openModal,
    startScreensaver,
  } = useAmbient();

  const [locating, setLocating] = useState(false);
  const [newQuoteText, setNewQuoteText] = useState('');
  const [newQuoteAuthor, setNewQuoteAuthor] = useState('');
  const { isInstalled, isTWA, canPromptDirectly, promptInstall } = usePWAInstall();

  if (activeModal !== 'settings') return null;

  const handleAddQuote = () => {
    const trimmed = newQuoteText.trim();
    if (!trimmed) return;
    const entry: Quote = {
      quote: trimmed,
      author: newQuoteAuthor.trim() || 'Personal',
    };
    const next = [...(Array.isArray(state.customQuotes) ? state.customQuotes : []), entry];
    updateState({ customQuotes: next, showQuote: true });
    setNewQuoteText('');
    setNewQuoteAuthor('');
  };

  const handleRemoveQuote = (idx: number) => {
    const current = Array.isArray(state.customQuotes) ? state.customQuotes : [];
    updateState({ customQuotes: current.filter((_, i) => i !== idx) });
  };

  const handleExportSettings = () => {
    const { isPremium: _p, subscriptionPlan: _s, ...exportable } = state;
    void _p;
    void _s;
    const blob = new Blob([JSON.stringify(exportable, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ambient-clock-settings.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSettings = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        const safeUpdates: Partial<AmbientState> = {};
        const allowedKeys = Object.keys(DEFAULT_STATE) as (keyof AmbientState)[];
        for (const key of allowedKeys) {
          if (key === 'isPremium' || key === 'subscriptionPlan') continue;
          if (!(key in parsed)) continue;
          const defaultVal = DEFAULT_STATE[key];
          const incomingVal = parsed[key];
          if (Array.isArray(defaultVal)) {
            if (key === 'customQuotes') {
              if (Array.isArray(incomingVal)) {
                const validQuotes = incomingVal.filter(
                  (q): q is Quote =>
                    Boolean(q) &&
                    typeof q === 'object' &&
                    typeof (q as Quote).quote === 'string' &&
                    typeof (q as Quote).author === 'string'
                );
                safeUpdates.customQuotes = validQuotes;
              }
            } else if (Array.isArray(incomingVal) && incomingVal.every(v => typeof v === 'string')) {
              (safeUpdates as Record<string, unknown>)[key] = incomingVal;
            }
          } else if (typeof incomingVal === typeof defaultVal) {
            (safeUpdates as Record<string, unknown>)[key] = incomingVal;
          }
        }
        if (!state.isPremium) {
          if (safeUpdates.theme && PREMIUM_THEMES.some(t => t.id === safeUpdates.theme)) {
            delete safeUpdates.theme;
          }
          if (
            safeUpdates.clockFont &&
            ALL_FONTS.some(f => f.id === safeUpdates.clockFont && f.isPremium)
          ) {
            delete safeUpdates.clockFont;
          }
          if (safeUpdates.activeSound && safeUpdates.activeSound !== 'off') {
            delete safeUpdates.activeSound;
          }
        }
        updateState(safeUpdates);
      } catch {
        alert('Invalid settings JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleInstallClick = async () => {
    if (canPromptDirectly) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') return;
    }
    openModal('install');
  };

  const handleThemeSelect = (themeId: ThemeId, isPremium?: boolean) => {
    if (isPremium && !state.isPremium) {
      openModal('premium');
      return;
    }
    setTheme(themeId);
  };

  const handleFontSelect = (fontId: FontId, isPremium?: boolean) => {
    if (isPremium && !state.isPremium) {
      openModal('premium');
      return;
    }
    setFont(fontId);
  };


  const handleGeolocate = () => {
    if (navigator.geolocation) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        async pos => {
          setLocating(false);
          try {
            const geoRes = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=en`
            );
            const geoData = await geoRes.json();
            const cityName =
              geoData.city || geoData.locality || geoData.principalSubdivision || 'Local Area';
            updateState({ weatherCity: cityName });
          } catch {
            updateState({ weatherCity: 'Local Area' });
          }
        },
        () => {
          setLocating(false);
          alert('Unable to detect location. Please check browser permissions or type your city.');
        },
        { timeout: 8000 }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  const handleWorldCityChange = (index: number, val: string) => {
    const current = [...(state.worldCities || ['America/New_York', 'Europe/London', 'Asia/Tokyo'])];
    current[index] = val;
    updateState({ worldCities: current });
  };

  return (
    <div
      className="modal-overlay active"
      id="settings-overlay"
      onClick={e => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="settings-modal" role="dialog" aria-labelledby="modal-heading">
        <div className="modal-header">
          <h2 className="modal-title" id="modal-heading">
            <span>⚙️</span> Ambient Preferences
          </h2>
          <button className="close-btn" onClick={closeModal} aria-label="Close Settings">
            ✕
          </button>
        </div>

        <div className="modal-body">
          {/* Animated Background Themes */}
          <div className="setting-group">
            <div className="setting-title">Animated Background Themes</div>
            <div className="themes-grid" id="themes-grid">
              {FREE_THEMES.map(theme => (
                <div
                  key={theme.id}
                  className={`theme-card ${state.theme === theme.id ? 'active' : ''}`}
                  onClick={() => handleThemeSelect(theme.id)}
                >
                  <div className="theme-preview" style={{ background: theme.previewBg }} />
                  <span className="theme-name">{theme.name}</span>
                </div>
              ))}
            </div>

            {/* Premium Soft & Aesthetic Themes */}
            <div
              className="setting-title"
              style={{ marginTop: '1.25rem', display: 'flex', alignItems: 'center' }}
            >
              <span>✨ Premium Soft & Aesthetic Themes</span>
              <span
                className="premium-badge"
                id="premium-status-badge"
                style={{
                  background: state.isPremium
                    ? 'linear-gradient(135deg, #10b981, #3b82f6)'
                    : 'linear-gradient(135deg, #f59e0b, #ec4899)',
                  cursor: 'pointer',
                }}
                onClick={() => openModal('premium')}
              >
                {state.isPremium ? '✨ PREMIUM ACTIVE' : 'PRICING PLANS'}
              </span>
            </div>

            <div className="themes-grid" id="premium-themes-grid">
              {PREMIUM_THEMES.map(theme => (
                <div
                  key={theme.id}
                  className={`theme-card ${state.theme === theme.id ? 'active' : ''} ${
                    !state.isPremium ? 'locked' : ''
                  }`}
                  onClick={() => handleThemeSelect(theme.id, theme.isPremium)}
                >
                  <div className="theme-preview" style={{ background: theme.previewBg }} />
                  <span className="theme-name">{theme.name}</span>
                </div>
              ))}
            </div>

            {/* Solid Color Themes */}
            <div className="setting-title" style={{ marginTop: '1.25rem' }}>
              Solid Color Themes
            </div>
            <div className="themes-grid" id="solid-themes-grid">
              {SOLID_THEMES.map(theme => (
                <div
                  key={theme.id}
                  className={`theme-card ${state.theme === theme.id ? 'active' : ''}`}
                  onClick={() => handleThemeSelect(theme.id)}
                >
                  <div
                    className="theme-preview"
                    style={{
                      background: theme.previewBg,
                      border: '1px solid rgba(255,255,255,0.2)',
                    }}
                  />
                  <span className="theme-name">{theme.name}</span>
                </div>
              ))}
            </div>

            {/* Custom Solid Color Studio */}
            <div className="setting-row" style={{ marginTop: '0.75rem', flexDirection: 'column', alignItems: 'stretch' }}>
              <AmbientColorPicker
                color={state.customSolidColor || '#0F172A'}
                onChange={(newColor) => {
                  updateState({
                    customSolidColor: newColor,
                    ...(state.theme === 'solid-custom' ? { theme: 'solid-custom' } : {}),
                  });
                }}
                onApply={(newColor) => {
                  updateState({ customSolidColor: newColor, theme: 'solid-custom' });
                }}
                isActiveTheme={state.theme === 'solid-custom'}
                label="Custom Solid Color"
                sublabel="Select any custom dark or ambient tone"
                applyButtonText="Set Active"
              />
            </div>
          </div>

          {/* Clock & Typography Settings */}
          <div className="setting-group">
            <div className="setting-title">Display & Typography</div>

            <div
              className="setting-row"
              style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.5rem' }}
            >
              <div className="setting-label">
                <span>Clock Display Typeface</span>
                <span className="setting-sublabel">
                  Select a serif font with live specimen preview
                </span>
              </div>

              <div className="fonts-grid" id="fonts-grid" style={{ width: '100%' }}>
                {ALL_FONTS.map(font => (
                  <div
                    key={font.id}
                    className={`font-card ${state.clockFont === font.id ? 'active' : ''} ${
                      font.isPremium && !state.isPremium ? 'locked' : ''
                    }`}
                    onClick={() => handleFontSelect(font.id, font.isPremium)}
                  >
                    <div className="font-specimen" style={{ fontFamily: font.fontFamily }}>
                      {font.specimen}
                    </div>
                    <span className="font-name">{font.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="setting-row" style={{ marginTop: '1rem' }}>
              <div className="setting-label">24-Hour Format</div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-24h"
                  checked={state.is24Hour}
                  onChange={e => updateState({ is24Hour: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">Show Seconds</div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-seconds"
                  checked={state.showSeconds}
                  onChange={e => updateState({ showSeconds: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Clock Face Style (C)</span>
                <span className="setting-sublabel">Digital, classic analog, both, or retro flip</span>
              </div>
              <select
                id="clock-style-select"
                className="select-field"
                value={state.clockStyle || 'digital'}
                onChange={e => updateState({ clockStyle: e.target.value as ClockStyle })}
              >
                <option value="digital">Digital</option>
                <option value="analog">Analog Classic</option>
                <option value="both">Analog + Digital</option>
                <option value="flip">Flip Clock</option>
              </select>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Blinking Colon</span>
                <span className="setting-sublabel">Classic pulse separator in Digital &amp; Flip</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-blink-colon"
                  checked={Boolean(state.blinkColon)}
                  onChange={e => updateState({ blinkColon: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>OLED Pixel Shift</span>
                <span className="setting-sublabel">Subtle ±4px drift every minute for burn-in safety</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-pixel-shift"
                  checked={Boolean(state.pixelShift)}
                  onChange={e => updateState({ pixelShift: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Date Format</span>
                <span className="setting-sublabel">Display format below the clock</span>
              </div>
              <select
                id="date-format-select"
                className="select-field"
                value={state.dateFormat || 'long'}
                onChange={e => updateState({ dateFormat: e.target.value as DateFormatMode })}
              >
                <option value="long">Long (Friday, Jan 1, 2027)</option>
                <option value="short">Short (Fri, Jan 1)</option>
                <option value="iso">ISO (2027-01-01)</option>
                <option value="numeric">Numeric (1/1/2027)</option>
              </select>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Clock Scale</span>
                <span className="setting-sublabel">{Math.round((state.clockScale || 1) * 100)}%</span>
              </div>
              <input
                type="range"
                id="clock-scale-slider"
                className="range-slider"
                min="0.6"
                max="1.4"
                step="0.05"
                value={state.clockScale || 1}
                onChange={e => updateState({ clockScale: parseFloat(e.target.value) })}
                style={{ width: '140px' }}
              />
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Screen Dimmer (D)</span>
                <span className="setting-sublabel">Brightness {state.brightness ?? 100}%</span>
              </div>
              <input
                type="range"
                id="brightness-slider"
                className="range-slider"
                min="15"
                max="100"
                step="5"
                value={state.brightness ?? 100}
                onChange={e => updateState({ brightness: parseInt(e.target.value, 10) })}
                style={{ width: '140px' }}
              />
            </div>

            <div className="setting-row">
              <div className="setting-label">Show Date</div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-show-date"
                  checked={state.showDate ?? true}
                  onChange={e => updateState({ showDate: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Greeting Message</span>
                <span className="setting-sublabel">Calm time-of-day greeting above the clock</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-greeting"
                  checked={Boolean(state.showGreeting)}
                  onChange={e => updateState({ showGreeting: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            {state.showGreeting && (
              <div className="setting-row">
                <div className="setting-label">Your Name (optional)</div>
                <input
                  type="text"
                  id="greeting-name-input"
                  className="input-field"
                  placeholder="e.g. Raj"
                  maxLength={32}
                  value={state.userName || ''}
                  onChange={e => updateState({ userName: e.target.value })}
                  style={{ width: '160px' }}
                />
              </div>
            )}

            <div className="setting-row">
              <div className="setting-label">
                <span>Live Time in Tab Title</span>
                <span className="setting-sublabel">Show current time in browser tab</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-title-clock"
                  checked={Boolean(state.showTitleClock)}
                  onChange={e => updateState({ showTitleClock: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>
          </div>

          {/* Widgets Settings */}
          <div className="setting-group">
            <div className="setting-title">Widgets Bar</div>

            <div className="setting-row">
              <div className="setting-label">Ambient Rotating Quote</div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-quote-widget"
                  checked={state.showQuote}
                  onChange={e => updateState({ showQuote: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">Weather Chip Widget</div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-weather-widget"
                  checked={state.showWeather}
                  onChange={e => updateState({ showWeather: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Weather Location & Units</span>
                <span className="setting-sublabel">
                  Enter any city worldwide or detect location
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                <input
                  type="text"
                  id="weather-city-input"
                  className="input-field"
                  placeholder="City Name"
                  value={state.weatherCity}
                  onChange={e => updateState({ weatherCity: e.target.value })}
                  style={{ width: '120px' }}
                />
                <button
                  className="action-btn secondary-btn"
                  id="weather-locate-btn"
                  title="Detect Current Location"
                  onClick={handleGeolocate}
                  style={{ padding: '0.55rem 0.7rem', fontSize: '0.9rem' }}
                >
                  {locating ? '⏳' : '📍'}
                </button>
                <select
                  id="weather-unit-select"
                  className="select-field"
                  value={state.weatherUnit}
                  onChange={e => updateState({ weatherUnit: e.target.value as 'C' | 'F' })}
                  style={{ width: '65px' }}
                >
                  <option value="C">°C</option>
                  <option value="F">°F</option>
                </select>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Pomodoro / Focus Timer</span>
                {state.focusSessionsToday > 0 && state.focusSessionsDate === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}` && (
                  <span className="setting-sublabel">
                    Today: {state.focusSessionsToday} sessions ({state.focusMinutesToday} min)
                  </span>
                )}
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-pomodoro-widget"
                  checked={state.showPomodoro}
                  onChange={e => updateState({ showPomodoro: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">Custom Countdown Timer</div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-countdown-widget"
                  checked={state.showCountdown}
                  onChange={e => updateState({ showCountdown: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Event Countdown</span>
                <span className="setting-sublabel">Count down to a target date or deadline</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-event-countdown"
                  checked={Boolean(state.showEventCountdown)}
                  onChange={e => updateState({ showEventCountdown: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            {state.showEventCountdown && (
              <div className="setting-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                <input
                  type="text"
                  id="event-title-input"
                  className="input-field"
                  placeholder="Event title"
                  maxLength={40}
                  value={state.eventTitle || ''}
                  onChange={e => updateState({ eventTitle: e.target.value })}
                  style={{ flex: '1 1 130px' }}
                />
                <input
                  type="datetime-local"
                  id="event-date-input"
                  className="input-field"
                  value={state.eventDate || ''}
                  onChange={e => updateState({ eventDate: e.target.value })}
                  style={{ flex: '1 1 180px' }}
                />
              </div>
            )}

            <div className="setting-row">
              <div className="setting-label">
                <span>Day / Week / Year Progress</span>
                <span className="setting-sublabel">Click the bar to cycle scopes</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {state.showDayProgress && (
                  <select
                    id="progress-scope-select"
                    className="select-field"
                    value={state.progressScope || 'day'}
                    onChange={e => updateState({ progressScope: e.target.value as ProgressScope })}
                    style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}
                  >
                    <option value="day">Today</option>
                    <option value="week">Week</option>
                    <option value="year">Year</option>
                  </select>
                )}
                <label className="switch">
                  <input
                    type="checkbox"
                    id="toggle-day-progress"
                    checked={Boolean(state.showDayProgress)}
                    onChange={e => updateState({ showDayProgress: e.target.checked })}
                  />
                  <span className="slider" />
                </label>
              </div>
            </div>

            <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.45rem' }}>
              <div className="setting-label">
                <span>Custom Quotes &amp; Mantras</span>
                <span className="setting-sublabel">Added quotes rotate inside the Quote widget</span>
              </div>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  id="custom-quote-input"
                  className="input-field"
                  placeholder="Write a calm quote or mantra..."
                  maxLength={140}
                  value={newQuoteText}
                  onChange={e => setNewQuoteText(e.target.value)}
                  style={{ flex: '2 1 180px' }}
                />
                <input
                  type="text"
                  id="custom-quote-author-input"
                  className="input-field"
                  placeholder="Author"
                  maxLength={40}
                  value={newQuoteAuthor}
                  onChange={e => setNewQuoteAuthor(e.target.value)}
                  style={{ flex: '1 1 100px' }}
                />
                <button
                  type="button"
                  className="action-btn secondary-btn"
                  id="add-custom-quote-btn"
                  onClick={handleAddQuote}
                  style={{ padding: '0.5rem 0.85rem' }}
                >
                  Add
                </button>
              </div>
              {Array.isArray(state.customQuotes) && state.customQuotes.length > 0 && (
                <div className="custom-quotes-list">
                  {state.customQuotes.map((q, idx) => (
                    <div key={`${q.quote}-${idx}`} className="custom-quote-item">
                      <span>"{q.quote}" — {q.author}</span>
                      <button
                        type="button"
                        className="custom-quote-remove"
                        onClick={() => handleRemoveQuote(idx)}
                        aria-label="Remove quote"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="setting-row">
              <div className="setting-label">Stopwatch with Laps</div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-stopwatch-widget"
                  checked={Boolean(state.showStopwatch)}
                  onChange={e => updateState({ showStopwatch: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Breathing Focus Guide</span>
                <span className="setting-sublabel">Box (4-4-4-4) or Relax (4-7-8) pacer</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {state.showBreathing && (
                  <select
                    id="breathing-pattern-select"
                    className="select-field"
                    value={state.breathingPattern || 'box'}
                    onChange={e =>
                      updateState({ breathingPattern: e.target.value as BreathingPattern })
                    }
                    style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}
                  >
                    <option value="box">4-4-4-4</option>
                    <option value="relax">4-7-8</option>
                  </select>
                )}
                <label className="switch">
                  <input
                    type="checkbox"
                    id="toggle-breathing-widget"
                    checked={Boolean(state.showBreathing)}
                    onChange={e => updateState({ showBreathing: e.target.checked })}
                  />
                  <span className="slider" />
                </label>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Battery Status Chip</span>
                <span className="setting-sublabel">Shown on supported browsers &amp; devices</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-battery-widget"
                  checked={Boolean(state.showBattery)}
                  onChange={e => updateState({ showBattery: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">Ambient Soundscape Chip</div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-soundscape-widget"
                  checked={state.showSoundscape}
                  onChange={e => updateState({ showSoundscape: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">World Clock Multi-Timezone</div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-worldclock-widget"
                  checked={state.showWorldClock}
                  onChange={e => updateState({ showWorldClock: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>World Clock Cities</span>
                <span className="setting-sublabel">Select 3 global cities to display</span>
              </div>
              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                {[0, 1, 2].map(idx => (
                  <select
                    key={idx}
                    className="select-field"
                    value={state.worldCities?.[idx] || WORLD_CITIES_OPTIONS[idx].value}
                    onChange={e => handleWorldCityChange(idx, e.target.value)}
                    style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}
                  >
                    {WORLD_CITIES_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ))}
              </div>
            </div>
          </div>

          {/* Nightstand / Sleep Mode Settings */}
          <div className="setting-group">
            <div className="setting-title">Nightstand / Sleep Mode (N)</div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Ultra-Dim Red Light Mode</span>
                <span className="setting-sublabel">
                  Soft red night vision (#ef4444), hides seconds & stops canvas CPU usage
                </span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-nightstand-mode"
                  checked={state.isNightstand}
                  onChange={e => setNightstandMode(e.target.checked)}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Sleep Timer</span>
                <span className="setting-sublabel">
                  Stops soundscape and activates Nightstand mode
                </span>
              </div>
              <select
                id="sleep-timer-select"
                className="select-field"
                value={String(state.sleepTimerMin || 0)}
                onChange={e => updateState({ sleepTimerMin: parseInt(e.target.value, 10) })}
              >
                <option value="0">Off</option>
                <option value="15">15 Minutes</option>
                <option value="30">30 Minutes</option>
                <option value="60">1 Hour</option>
                <option value="90">90 Minutes</option>
              </select>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Auto-Nightstand Schedule</span>
                <span className="setting-sublabel">Automatically switch on/off during quiet hours</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-auto-nightstand"
                  checked={Boolean(state.autoNightstand)}
                  onChange={e => updateState({ autoNightstand: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            {state.autoNightstand && (
              <div className="setting-row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Start</span>
                <input
                  type="time"
                  id="nightstand-start-input"
                  className="input-field"
                  value={state.nightstandStart || '22:00'}
                  onChange={e => updateState({ nightstandStart: e.target.value })}
                  style={{ width: '110px' }}
                />
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>End</span>
                <input
                  type="time"
                  id="nightstand-end-input"
                  className="input-field"
                  value={state.nightstandEnd || '07:00'}
                  onChange={e => updateState({ nightstandEnd: e.target.value })}
                  style={{ width: '110px' }}
                />
              </div>
            )}

            <div className="setting-row">
              <div className="setting-label">
                <span>Hourly Chime</span>
                <span className="setting-sublabel">Soft bell at the top of each hour</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-hourly-chime"
                  checked={Boolean(state.hourlyChime)}
                  onChange={e => updateState({ hourlyChime: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Gentle Bedside Alarm</span>
                <span className="setting-sublabel">Rings while Ambient Clock stays open</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="time"
                  id="alarm-time-input"
                  className="input-field"
                  value={state.alarmTime || '07:00'}
                  onChange={e => updateState({ alarmTime: e.target.value })}
                  style={{ width: '110px' }}
                />
                <label className="switch">
                  <input
                    type="checkbox"
                    id="toggle-alarm"
                    checked={Boolean(state.alarmEnabled)}
                    onChange={e => updateState({ alarmEnabled: e.target.checked })}
                  />
                  <span className="slider" />
                </label>
              </div>
            </div>
          </div>

          {/* Screensaver Settings */}
          <div className="setting-group">
            <div className="setting-title">OLED Screensaver Customization</div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Auto-Trigger Timeout</span>
                <span className="setting-sublabel">Inactivity delay before screensaver</span>
              </div>
              <select
                id="screensaver-timeout-select"
                className="select-field"
                value={String(state.screensaverTimeout)}
                onChange={e => updateState({ screensaverTimeout: parseFloat(e.target.value) })}
              >
                <option value="0">Off (Manual Only)</option>
                <option value="0.5">30 Seconds</option>
                <option value="2">2 Minutes</option>
                <option value="5">5 Minutes</option>
                <option value="10">10 Minutes</option>
              </select>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Display Date, Day & Year</span>
                <span className="setting-sublabel">Show full date below screensaver clock</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-screensaver-date"
                  checked={state.screensaverShowDate}
                  onChange={e => updateState({ screensaverShowDate: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Display AM / PM Badge</span>
                <span className="setting-sublabel">Show AM/PM badge in screensaver mode</span>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  id="toggle-screensaver-ampm"
                  checked={state.screensaverShowAmPm}
                  onChange={e => updateState({ screensaverShowAmPm: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Screensaver Time Size</span>
                <span className="setting-sublabel">Adjust readout font scale</span>
              </div>
              <select
                id="screensaver-size-select"
                className="select-field"
                value={state.screensaverFontSize || 'medium'}
                onChange={e =>
                  updateState({ screensaverFontSize: e.target.value as ScreensaverSize })
                }
              >
                <option value="small">Small</option>
                <option value="medium">Medium (Default)</option>
                <option value="large">Large</option>
                <option value="xlarge">Extra Large</option>
                <option value="full">Maximum Fullscreen (Screen Fit)</option>
              </select>
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Screensaver Time Color</span>
                <span className="setting-sublabel">Choose a color for the drifting clock</span>
              </div>
              <select
                id="screensaver-color-select"
                className="select-field"
                value={state.screensaverColorMode || 'dim-white'}
                onChange={e =>
                  updateState({ screensaverColorMode: e.target.value as ScreensaverColorMode })
                }
              >
                <option value="bright-white">Bright Clear White ⚪</option>
                <option value="dim-white">Ambient Dim White</option>
                <option value="neon-cyan">Neon Cyan</option>
                <option value="emerald">Emerald Green</option>
                <option value="hot-pink">Hot Pink</option>
                <option value="amber">Amber Gold</option>
                <option value="sunset">Sunset Coral</option>
                <option value="theme-accent">Active Theme Accent</option>
                <option value="custom">Custom Color...</option>
              </select>
            </div>

            {state.screensaverColorMode === 'custom' && (
              <div className="setting-row" id="screensaver-custom-color-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <AmbientColorPicker
                  color={state.screensaverCustomColor || '#38BDF8'}
                  onChange={(newColor) => updateState({ screensaverCustomColor: newColor })}
                  label="Screensaver Glow Color"
                  sublabel="Color for clock digits, particles, and ambient aura"
                />
              </div>
            )}

            <div className="setting-row" style={{ marginTop: '0.5rem' }}>
              <button
                className="action-btn"
                id="start-screensaver-btn"
                onClick={() => {
                  closeModal();
                  startScreensaver();
                }}
                style={{ width: '100%' }}
              >
                <span>🌙</span> Launch Screensaver Now
              </button>
            </div>
          </div>

          {/* App Installation & Offline Standalone Access (hidden inside Android TWA) */}
          {!isTWA && (
          <div className="setting-group" id="install-app-setting-group" style={{ marginTop: '0.5rem' }}>
            <div className="setting-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>📱 Install Ambient to Device</span>
              {isInstalled ? (
                <span className="install-badge installed">
                  <CheckCircle2 size={13} /> Installed
                </span>
              ) : (
                <span className="install-badge available">
                  <Sparkles size={13} /> App Ready
                </span>
              )}
            </div>

            <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.4rem' }}>
              <div className="setting-label">
                <span>Distraction-Free Desktop / Mobile App</span>
                <span className="setting-sublabel">
                  Install Ambient directly onto your PC, Mac, iPhone, iPad, or Android device. Eliminates browser tabs and URL bars for a clean, full-screen ambient display with instant launch.
                </span>
              </div>
            </div>

            <div className="setting-row" style={{ marginTop: '0.75rem', gap: '0.75rem' }}>
              <button
                className="action-btn"
                id="settings-install-app-btn"
                onClick={handleInstallClick}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  background: isInstalled
                    ? 'rgba(52, 211, 153, 0.15)'
                    : 'linear-gradient(135deg, rgba(56, 189, 248, 0.25), rgba(129, 140, 248, 0.25))',
                  border: isInstalled ? '1px solid rgba(52, 211, 153, 0.4)' : '1px solid rgba(56, 189, 248, 0.4)',
                  color: isInstalled ? '#34d399' : '#38bdf8',
                }}
              >
                {isInstalled ? (
                  <>
                    <CheckCircle2 size={16} /> App Already Installed
                  </>
                ) : (
                  <>
                    <Download size={16} /> Install Ambient App
                  </>
                )}
              </button>

              <button
                className="action-btn secondary-btn"
                id="settings-install-guide-btn"
                onClick={() => openModal('install')}
                style={{ padding: '0 1rem' }}
                title="View installation instructions"
              >
                Device Guide
              </button>
            </div>
          </div>
          )}

          {/* Keyboard Shortcuts */}
          <div className="setting-group" style={{ marginTop: '0.5rem' }}>
            <div className="setting-title">Keyboard Shortcuts</div>
            <div className="shortcuts-grid">
              <div className="shortcut-item"><span className="shortcut-key">S</span> Settings</div>
              <div className="shortcut-item"><span className="shortcut-key">F</span> Fullscreen</div>
              <div className="shortcut-item"><span className="shortcut-key">C</span> Clock Style</div>
              <div className="shortcut-item"><span className="shortcut-key">D</span> Dimmer</div>
              <div className="shortcut-item"><span className="shortcut-key">N</span> Nightstand</div>
              <div className="shortcut-item"><span className="shortcut-key">M</span> Mute Audio</div>
              <div className="shortcut-item"><span className="shortcut-key">Z</span> Screensaver</div>
              <div className="shortcut-item"><span className="shortcut-key">?</span> Help Guide</div>
              <div className="shortcut-item"><span className="shortcut-key">Esc</span> Close / Exit</div>
            </div>
          </div>

          {/* Backup & Restore Preferences */}
          <div className="setting-group" style={{ marginTop: '0.5rem' }}>
            <div className="setting-title">Backup &amp; Restore Preferences</div>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              <button
                type="button"
                className="action-btn secondary-btn"
                id="export-settings-btn"
                onClick={handleExportSettings}
                style={{ flex: '1 1 140px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}
              >
                <Download size={15} /> Export JSON
              </button>
              <label
                className="action-btn secondary-btn"
                style={{ flex: '1 1 140px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', cursor: 'pointer' }}
              >
                <Upload size={15} /> Import JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportSettings}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </div>

          {/* Reset All Settings */}
          <div className="setting-group" style={{ marginTop: '0.5rem' }}>
            <button
              className="action-btn secondary-btn"
              id="reset-defaults-btn"
              onClick={() => {
                if (window.confirm('Reset all preferences to clean defaults?')) {
                  resetDefaults();
                }
              }}
              style={{
                width: '100%',
                borderColor: 'rgba(239, 68, 68, 0.4)',
                color: '#f87171',
              }}
            >
              🔄 Turn Off All Settings & Reset to Clean Default
            </button>
          </div>

          {/* Google AdSense Banner Container */}
          <div className="setting-group" id="adsense-banner" style={{ marginTop: '0.5rem' }}>
            <div className="setting-title">Sponsored Announcement</div>
            <AdSenseBanner adClient="ca-pub-7606917595989618" adSlot="1234567890" />
          </div>

          {/* Privacy Policy, Contact & Help */}
          <div
            className="setting-group"
            id="settings-legal-links"
            style={{
              marginTop: '0.5rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--glass-border)',
            }}
          >
            <div className="setting-title">Legal &amp; Support</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.5rem' }}>
              <a
                href="./privacy.html"
                target={isTWA ? undefined : '_blank'}
                rel={isTWA ? undefined : 'noopener noreferrer'}
                className="action-btn secondary-btn"
                id="settings-privacy-link"
                style={{
                  flex: '1 1 120px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  textDecoration: 'none',
                  fontSize: '0.85rem',
                }}
              >
                <Shield size={15} /> Privacy Policy
              </a>
              <a
                href="./contact.html"
                target={isTWA ? undefined : '_blank'}
                rel={isTWA ? undefined : 'noopener noreferrer'}
                className="action-btn secondary-btn"
                id="settings-contact-link"
                style={{
                  flex: '1 1 120px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  textDecoration: 'none',
                  fontSize: '0.85rem',
                }}
              >
                <Mail size={15} /> Contact
              </a>
              <a
                href="./help.html"
                target={isTWA ? undefined : '_blank'}
                rel={isTWA ? undefined : 'noopener noreferrer'}
                className="action-btn secondary-btn"
                id="settings-help-link"
                style={{
                  flex: '1 1 120px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  textDecoration: 'none',
                  fontSize: '0.85rem',
                }}
              >
                <HelpCircle size={15} /> Help
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
