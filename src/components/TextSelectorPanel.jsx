import React, { useState } from 'react';
import { Type } from 'lucide-react';
import GlyphPreview from './GlyphPreview';

const TextSelectorPanel = ({ bdf, selectedEncoding, onSelect }) => {
    const [text, setText] = useState('Antigravity');

    const handleCharClick = (char) => {
        const codePoint = char.codePointAt(0);
        onSelect(codePoint);
    };

    return (
        <div className="text-selector-panel">
            <div className="text-input-wrapper">
                <Type size={16} className="input-icon" />
                <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type or paste text here to select characters..."
                    className="text-selector-input"
                />
            </div>
            <div className="character-buttons">
                {text ? Array.from(text).map((char, i) => {
                    const codePoint = char.codePointAt(0);
                    const index = bdf.glyphs.findIndex(g => g.encoding === codePoint);
                    const isSelected = codePoint === selectedEncoding;
                    const isMissing = index === -1;

                    return (
                        <button
                            key={`${i}-${codePoint}`}
                            className={`char-button ${isSelected ? 'selected' : ''} ${isMissing ? 'missing' : ''}`}
                            onClick={() => handleCharClick(char)}
                            title={isMissing ? `Create '${char}' (U+${codePoint.toString(16).toUpperCase().padStart(4, '0')})` : `Edit '${char}' (U+${codePoint.toString(16).toUpperCase().padStart(4, '0')})`}
                        >
                            <div className="char-button-preview">
                                {index !== -1 ? <GlyphPreview glyph={bdf.glyphs[index]} pxSize={1} /> : <span className="empty-placeholder"></span>}
                            </div>
                            <div className="char-button-text">
                                {char}
                            </div>
                        </button>
                    );
                }) : (
                    <div className="empty-text-hint">Type some text above to see characters here...</div>
                )}
            </div>
        </div>
    );
};

export default TextSelectorPanel;
