import React, { useState, useEffect } from 'react';
import { Layers, X, CheckCircle2 } from 'lucide-react';

function MergeModal({ mergeCandidateBdf, onMerge, onCancel }) {
    const [dwidths, setDwidths] = useState([]);
    const [selectedDwidths, setSelectedDwidths] = useState(new Set());

    useEffect(() => {
        if (mergeCandidateBdf && mergeCandidateBdf.glyphs) {
            // Collect unique DWIDTH values
            const uniqueDwidths = new Set();
            mergeCandidateBdf.glyphs.forEach(glyph => {
                if (glyph.dwidth && glyph.dwidth[0] !== undefined) {
                    uniqueDwidths.add(glyph.dwidth[0]);
                }
            });
            const sortedDwidths = Array.from(uniqueDwidths).sort((a, b) => a - b);
            setDwidths(sortedDwidths);
            // Select all by default
            setSelectedDwidths(new Set(sortedDwidths));
        }
    }, [mergeCandidateBdf]);

    const toggleAll = () => {
        if (selectedDwidths.size === dwidths.length) {
            setSelectedDwidths(new Set());
        } else {
            setSelectedDwidths(new Set(dwidths));
        }
    };

    const toggleDwidth = (dwidth) => {
        const newSelected = new Set(selectedDwidths);
        if (newSelected.has(dwidth)) {
            newSelected.delete(dwidth);
        } else {
            newSelected.add(dwidth);
        }
        setSelectedDwidths(newSelected);
    };

    const handleMerge = () => {
        onMerge(Array.from(selectedDwidths));
    };

    if (!mergeCandidateBdf) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-container">
                <div className="modal-header">
                    <div className="modal-title">
                        <Layers size={24} />
                        <h3>Merge Font Selection</h3>
                    </div>
                    <button className="modal-close" onClick={onCancel} title="Close">
                        <X size={20} />
                    </button>
                </div>

                <div className="modal-content">
                    <p className="modal-description">
                        This font contains <strong>{mergeCandidateBdf.glyphs.length}</strong> glyphs.
                        Select the Advance Width (DWIDTH) values you want to import into your current project.
                    </p>

                    <div className="dwidth-selection-area">
                        <div className="dwidth-list-header">
                            <h4>Advance Widths ({dwidths.length})</h4>
                            <label className="checkbox-label" style={{ background: 'transparent', border: 'none', padding: 0 }}>
                                <input
                                    type="checkbox"
                                    checked={dwidths.length > 0 && selectedDwidths.size === dwidths.length}
                                    onChange={toggleAll}
                                />
                                <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>Select All</span>
                            </label>
                        </div>

                        <div className="checkbox-list">
                            {dwidths.map(dw => {
                                const count = mergeCandidateBdf.glyphs.filter(g => g.dwidth && g.dwidth[0] === dw).length;
                                const isSelected = selectedDwidths.has(dw);
                                return (
                                    <label key={dw} className={`checkbox-label ${isSelected ? 'selected' : ''}`}>
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => toggleDwidth(dw)}
                                        />
                                        <span>Width {dw}</span>
                                        <span className="glyph-count">{count}</span>
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="modal-actions">
                    <button className="button-cancel" onClick={onCancel}>Cancel</button>
                    <button
                        className="btn-merge-action"
                        onClick={handleMerge}
                        disabled={selectedDwidths.size === 0}
                    >
                        Merge {selectedDwidths.size > 0 ? `(${selectedDwidths.size} widths)` : ''}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default MergeModal;

