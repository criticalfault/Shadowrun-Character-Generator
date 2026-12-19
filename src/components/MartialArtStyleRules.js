import React from 'react';
import { styleRules, styleModifiersActive, STYLE_MODIFIER_MIN_RATING } from '../utils/martialArts';

// Advantages and disadvantages of a martial arts style (CC pp. 88-90).
// rating: the character's rating, or null when previewing a style before buying it.
const MartialArtStyleRules = ({ styleName, rating = null, compact = false }) => {
  const rules = styleRules(styleName);
  if (!rules) return null;
  const inactive = rating !== null && !styleModifiersActive(rating);
  const size = compact ? '0.75rem' : '0.85rem';
  const alias = rules.style.toLowerCase() !== String(styleName).replace(/^MA:\s*/, '').toLowerCase();

  return (
    <div style={{ fontSize: size, maxWidth: 800, margin: compact ? '2px 0 4px' : '6px 0', opacity: inactive ? 0.6 : 1 }}
      data-testid={`style-rules-${styleName}`}>
      {alias && <div style={{ color: '#666' }}>Same game effects as {rules.style} (CC p. 88).</div>}
      {rules.advantages.length > 0 && (
        <div><strong style={{ color: '#2e7d32' }}>{rules.disadvantages.length ? 'Advantages:' : 'Advantages/Disadvantages:'}</strong> {rules.advantages.join(' ')}</div>
      )}
      {rules.disadvantages.length > 0 && (
        <div><strong style={{ color: '#c62828' }}>Disadvantages:</strong> {rules.disadvantages.join(' ')}</div>
      )}
      {rules.note && <div style={{ color: '#666' }}>{rules.note}</div>}
      <div style={{ color: '#666' }}>
        {inactive
          ? `Not in effect yet: style modifiers apply at Rating ${STYLE_MODIFIER_MIN_RATING} or higher (CC p. 88).`
          : rating === null
            ? `Applies whenever the style is used at Rating ${STYLE_MODIFIER_MIN_RATING} or higher (CC p. ${rules.page}).`
            : `CC p. ${rules.page}`}
      </div>
    </div>
  );
};

export default MartialArtStyleRules;
