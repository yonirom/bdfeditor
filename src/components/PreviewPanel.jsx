import React from 'react';

const PreviewPanel = ({ bdf }) => {
    const sampleText = "The quick brown fox jumps over the lazy dog. 0123456789";

    // Real-time rendering of BDF font is complex in canvas, 
    // for now we'll show a "Font Info" and a simple character preview.

    return (
        <div className="preview-panel">
            <div className="panel-section">
                <h3>Font Info</h3>
                <div className="info-grid">
                    <div className="info-item">
                        <span className="label">Family</span>
                        <span className="value">{bdf.properties.FAMILY_NAME || 'Unknown'}</span>
                    </div>
                    <div className="info-item">
                        <span className="label">Weight</span>
                        <span className="value">{bdf.properties.WEIGHT_NAME || 'Regular'}</span>
                    </div>
                    <div className="info-item">
                        <span className="label">Size</span>
                        <span className="value">{bdf.metadata.size.pointSize}pt</span>
                    </div>
                    <div className="info-item">
                        <span className="label">Glyphs</span>
                        <span className="value">{bdf.glyphs.length}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PreviewPanel;
