import React from 'react';
import { Keyboard } from 'lucide-react';
import { useAmbient } from '../../context/AmbientContext';

const SHORTCUTS = [
  { key: 'S', label: 'Open Settings' },
  { key: 'F', label: 'Toggle Fullscreen' },
  { key: 'C', label: 'Cycle Clock Face (Digital / Analog / Both / Flip)' },
  { key: 'D', label: 'Cycle Dimmer (100% / 65% / 35%)' },
  { key: 'N', label: 'Toggle Nightstand Mode' },
  { key: 'M', label: 'Mute / Unmute Soundscape' },
  { key: 'Z', label: 'Start OLED Screensaver' },
  { key: '?', label: 'Show / Hide This Guide' },
  { key: 'Esc', label: 'Close Modal or Exit Screensaver' },
];

export const ShortcutsModal: React.FC = () => {
  const { activeModal, closeModal } = useAmbient();
  if (activeModal !== 'shortcuts') return null;

  return (
    <div
      className="modal-overlay active"
      id="shortcuts-overlay"
      onClick={e => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="settings-modal" style={{ maxWidth: '480px' }} role="dialog" aria-labelledby="shortcuts-heading">
        <div className="modal-header">
          <h2 className="modal-title" id="shortcuts-heading">
            <Keyboard size={20} /> Keyboard Shortcuts
          </h2>
          <button className="close-btn" onClick={closeModal} aria-label="Close Shortcuts">
            ✕
          </button>
        </div>

        <div className="modal-body" style={{ gap: '0.6rem' }}>
          {SHORTCUTS.map(item => (
            <div key={item.key} className="shortcut-item" style={{ justifyContent: 'space-between' }}>
              <span>{item.label}</span>
              <span className="shortcut-key">{item.key}</span>
            </div>
          ))}
          <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)', marginTop: '0.5rem' }}>
            Tip: Double-click the clock anytime to toggle fullscreen.
          </p>
        </div>
      </div>
    </div>
  );
};
