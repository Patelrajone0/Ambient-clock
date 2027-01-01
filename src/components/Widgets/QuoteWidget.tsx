import React, { useState, useEffect, useMemo } from 'react';
import { QUOTES } from '../../constants';
import { useAmbient } from '../../context/AmbientContext';

export const QuoteWidget: React.FC = () => {
  const { state } = useAmbient();
  const allQuotes = useMemo(() => {
    const custom = Array.isArray(state.customQuotes) ? state.customQuotes : [];
    return custom.length > 0 ? [...custom, ...QUOTES] : QUOTES;
  }, [state.customQuotes]);

  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    setQuoteIndex(prev => prev % allQuotes.length);
  }, [allQuotes.length]);

  const nextQuote = () => {
    setQuoteIndex(prev => (prev + 1) % allQuotes.length);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIndex(prev => (prev + 1) % allQuotes.length);
    }, 60000);
    return () => clearInterval(timer);
  }, [allQuotes.length]);

  const currentQuote = allQuotes[quoteIndex] ?? QUOTES[0];

  return (
    <div className="widget-chip quote-widget" id="quote-widget">
      <span id="quote-text">"{currentQuote.quote}"</span>
      {currentQuote.author && (
        <span className="quote-author" id="quote-author">
          — {currentQuote.author}
        </span>
      )}
      <button
        className="quote-refresh-btn"
        id="quote-refresh-btn"
        title="Next Quote"
        aria-label="Next Quote"
        onClick={nextQuote}
      >
        ↻
      </button>
    </div>
  );
};
