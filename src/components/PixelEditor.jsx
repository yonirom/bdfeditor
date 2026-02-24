import React, { useState, useEffect } from 'react';
import { MousePointer2, Crop } from 'lucide-react';
import { bitmapToPixels } from '../utils/bdfParser';
import { getGlyphDescription } from '../utils/unicodeData';

const PixelEditor = ({ glyph, fontBoundingBox, properties, onUpdate, onUpdateBbx }) => {
    const [fbxGrid, setFbxGrid] = useState([]);
    const [isDrawing, setIsDrawing] = useState(false);
    const [drawMode, setDrawMode] = useState(true);

    // BBX Drag State
    const [isEditBoxMode, setIsEditBoxMode] = useState(false);
    const [boxDragStart, setBoxDragStart] = useState(null);
    const [boxDragCurrent, setBoxDragCurrent] = useState(null);

    useEffect(() => {
        if (glyph && fontBoundingBox) {
            const { width: FW, height: FH, xOffset: FX, yOffset: FY } = fontBoundingBox;
            const { width: gw, height: gh, xOffset: gx, yOffset: gy } = glyph.bbx;

            const grid = Array(FH).fill(null).map(() => Array(FW).fill(false));
            const glyphPixels = bitmapToPixels(glyph.bitmap, gw);

            const startX = gx - FX;
            const startY = (FH + FY) - (gh + gy);

            for (let r = 0; r < gh; r++) {
                for (let c = 0; c < gw; c++) {
                    const targetR = startY + r;
                    const targetC = startX + c;
                    if (targetR >= 0 && targetR < FH && targetC >= 0 && targetC < FW) {
                        grid[targetR][targetC] = glyphPixels[r][c];
                    }
                }
            }
            setFbxGrid(grid);
        }
    }, [glyph, fontBoundingBox]);

    const handleMouseDown = (row, col) => {
        if (isEditBoxMode) {
            setBoxDragStart({ row, col });
            setBoxDragCurrent({ row, col });
            setIsDrawing(true);
        } else {
            const newMode = !fbxGrid[row][col];
            setDrawMode(newMode);
            setIsDrawing(true);
            togglePixel(row, col, newMode);
        }
    };

    const handleMouseEnter = (row, col) => {
        if (isDrawing) {
            if (isEditBoxMode) {
                setBoxDragCurrent({ row, col });
            } else {
                togglePixel(row, col, drawMode);
            }
        }
    };

    const handleMouseUp = () => {
        setIsDrawing(false);
        if (isEditBoxMode && boxDragStart && boxDragCurrent) {
            const minR = Math.min(boxDragStart.row, boxDragCurrent.row);
            const maxR = Math.max(boxDragStart.row, boxDragCurrent.row);
            const minC = Math.min(boxDragStart.col, boxDragCurrent.col);
            const maxC = Math.max(boxDragStart.col, boxDragCurrent.col);

            const { width: FW, height: FH, xOffset: FX, yOffset: FY } = fontBoundingBox;

            const newGw = maxC - minC + 1;
            const newGh = maxR - minR + 1;
            const newGx = minC + FX;
            const newGy = (FH + FY) - maxR - 1;

            if (newGw > 0 && newGh > 0) {
                onUpdateBbx({ width: newGw, height: newGh, xOffset: newGx, yOffset: newGy });
            }

            setBoxDragStart(null);
            setBoxDragCurrent(null);
        }
    };

    const togglePixel = (row, col, mode) => {
        const newGrid = [...fbxGrid.map(r => [...r])];
        newGrid[row][col] = mode;
        setFbxGrid(newGrid);
        saveChanges(newGrid);
    };

    const saveChanges = (gridToSave = fbxGrid) => {
        const { width: FW, height: FH, xOffset: FX, yOffset: FY } = fontBoundingBox;
        const { width: gw, height: gh, xOffset: gx, yOffset: gy } = glyph.bbx;

        const startX = gx - FX;
        const startY = (FH + FY) - (gh + gy);

        const newBitmap = [];
        for (let r = 0; r < gh; r++) {
            let rowBits = "";
            for (let c = 0; c < gw; c++) {
                const gridR = startY + r;
                const gridC = startX + c;
                const bit = (gridR >= 0 && gridR < FH && gridC >= 0 && gridC < FW) ? gridToSave[gridR][gridC] : false;
                rowBits += bit ? '1' : '0';
            }

            const paddedBits = rowBits.padEnd(Math.ceil(gw / 8) * 8, '0');
            const hex = parseInt(paddedBits, 2).toString(16).toUpperCase().padStart(Math.ceil(gw / 8) * 2, '0');
            newBitmap.push(hex);
        }

        onUpdate(newBitmap);
    };

    if (!glyph || !fontBoundingBox || fbxGrid.length === 0) return null;

    const { width: FW, height: FH, xOffset: FX, yOffset: FY } = fontBoundingBox;
    const { width: gw, height: gh, xOffset: gx, yOffset: gy } = glyph.bbx;
    const startX = gx - FX;
    const startY = (FH + FY) - (gh + gy);

    // Calculate guide lines
    const baselineRow = FH + FY;
    const verticalBaseline = -FX;
    const dwidthLine = verticalBaseline + glyph.dwidth[0];

    const metrics = {
        ascent: baselineRow - parseInt(properties?.FONT_ASCENT || 0),
        descent: baselineRow + parseInt(properties?.FONT_DESCENT || 0),
        capHeight: baselineRow - parseInt(properties?.CAP_HEIGHT || 0),
        xHeight: baselineRow - parseInt(properties?.X_HEIGHT || 0)
    };

    return (
        <div className="pixel-editor-container" onMouseLeave={handleMouseUp}>
            <div className="editor-info">
                <div className="glyph-sample-text" style={{ width: '48px', height: '48px', fontSize: '28px' }} title="Reference Character">
                    {String.fromCodePoint(glyph.encoding)}
                </div>
                <div className="editor-info-text">
                    <h3>{glyph.name} ({getGlyphDescription(glyph.encoding)})</h3>
                    <div className="bbx-controls" style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '4px' }}>
                        <div className="mode-tabs" style={{ display: 'flex', background: 'var(--bg-main)', borderRadius: '6px', padding: '2px', border: '1px solid var(--border-subtle)' }}>
                            <button
                                onClick={() => setIsEditBoxMode(false)}
                                className={`mode-tab ${!isEditBoxMode ? 'active' : ''}`}
                                style={{ padding: '4px 8px', borderRadius: '4px', border: 'none', background: !isEditBoxMode ? 'var(--accent-primary)' : 'transparent', color: !isEditBoxMode ? '#fff' : 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}
                                title="Draw Pixels"
                            ><MousePointer2 size={14} /> Draw</button>
                            <button
                                onClick={() => setIsEditBoxMode(true)}
                                className={`mode-tab ${isEditBoxMode ? 'active' : ''}`}
                                style={{ padding: '4px 8px', borderRadius: '4px', border: 'none', background: isEditBoxMode ? 'var(--accent-primary)' : 'transparent', color: isEditBoxMode ? '#fff' : 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}
                                title="Drag Bounding Box"
                            ><Crop size={14} /> Edit Box</button>
                        </div>
                        <div style={{ width: '1px', height: '16px', background: 'var(--border-subtle)' }}></div>
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Font Box: {FW}x{FH}</span>
                        <div style={{ width: '1px', height: '16px', background: 'var(--border-subtle)' }}></div>
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Glyph Box:</span>
                        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <input
                                type="number"
                                value={gw}
                                onChange={(e) => onUpdateBbx({ width: parseInt(e.target.value) || 0, height: gh, xOffset: gx, yOffset: gy })}
                                style={{ width: '48px', padding: '2px 4px', background: 'var(--bg-main)', border: '1px solid var(--border-subtle)', color: 'var(--text-main)', borderRadius: '4px', fontSize: '0.75rem' }}
                                title="Width"
                            />
                            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>x</span>
                            <input
                                type="number"
                                value={gh}
                                onChange={(e) => onUpdateBbx({ width: gw, height: parseInt(e.target.value) || 0, xOffset: gx, yOffset: gy })}
                                style={{ width: '48px', padding: '2px 4px', background: 'var(--bg-main)', border: '1px solid var(--border-subtle)', color: 'var(--text-main)', borderRadius: '4px', fontSize: '0.75rem' }}
                                title="Height"
                            />
                        </div>
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>at</span>
                        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <input
                                type="number"
                                value={gx}
                                onChange={(e) => onUpdateBbx({ width: gw, height: gh, xOffset: parseInt(e.target.value) || 0, yOffset: gy })}
                                style={{ width: '48px', padding: '2px 4px', background: 'var(--bg-main)', border: '1px solid var(--border-subtle)', color: 'var(--text-main)', borderRadius: '4px', fontSize: '0.75rem' }}
                                title="X Offset"
                            />
                            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>,</span>
                            <input
                                type="number"
                                value={gy}
                                onChange={(e) => onUpdateBbx({ width: gw, height: gh, xOffset: gx, yOffset: parseInt(e.target.value) || 0 })}
                                style={{ width: '48px', padding: '2px 4px', background: 'var(--bg-main)', border: '1px solid var(--border-subtle)', color: 'var(--text-main)', borderRadius: '4px', fontSize: '0.75rem' }}
                                title="Y Offset"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="editor-workspace" style={{ overflow: 'auto', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 0' }}>
                <div
                    className="pixel-grid fbx-grid"
                    style={{
                        gridTemplateColumns: `repeat(${FW}, 16px)`,
                        width: 'max-content'
                    }}
                    onMouseUp={handleMouseUp}
                >
                    {fbxGrid.map((row, rIdx) =>
                        row.map((pixel, cIdx) => {
                            let isInsideGlyph = (
                                rIdx >= startY && rIdx < startY + gh &&
                                cIdx >= startX && cIdx < startX + gw
                            );

                            let isInsideDragBox = false;
                            if (isEditBoxMode && boxDragStart && boxDragCurrent) {
                                const minR = Math.min(boxDragStart.row, boxDragCurrent.row);
                                const maxR = Math.max(boxDragStart.row, boxDragCurrent.row);
                                const minC = Math.min(boxDragStart.col, boxDragCurrent.col);
                                const maxC = Math.max(boxDragStart.col, boxDragCurrent.col);
                                isInsideDragBox = rIdx >= minR && rIdx <= maxR && cIdx >= minC && cIdx <= maxC;

                                // Hide original glyph box while actively dragging to avoid visual confusion
                                isInsideGlyph = false;
                            }

                            const classes = ["pixel"];
                            if (pixel) classes.push("active");
                            if (isInsideGlyph) classes.push("glyph-area");
                            else classes.push("fbx-area");

                            if (isInsideDragBox) classes.push("drag-box-area");

                            if (rIdx === metrics.ascent) classes.push("guide-ascent");
                            if (rIdx === metrics.descent) classes.push("guide-descent");
                            if (rIdx === metrics.capHeight) classes.push("guide-cap");
                            if (rIdx === metrics.xHeight) classes.push("guide-x");
                            if (rIdx === baselineRow) classes.push("guide-baseline-h");

                            if (cIdx === verticalBaseline) classes.push("guide-baseline-v");
                            if (cIdx === dwidthLine) classes.push("guide-dwidth");

                            return (
                                <div
                                    key={`${rIdx}-${cIdx}`}
                                    className={classes.join(" ")}
                                    onMouseDown={() => handleMouseDown(rIdx, cIdx)}
                                    onMouseEnter={() => handleMouseEnter(rIdx, cIdx)}
                                />
                            );
                        })
                    )}
                </div>

                <div className="legend">
                    <div className="legend-item"><span className="line guide-ascent"></span> Ascent</div>
                    <div className="legend-item"><span className="line guide-cap"></span> Cap Height</div>
                    <div className="legend-item"><span className="line guide-x"></span> X-Height</div>
                    <div className="legend-item"><span className="line guide-baseline-h"></span> Baseline (H)</div>
                    <div className="legend-item"><span className="line guide-descent"></span> Descent</div>
                    <div className="legend-item"><span className="line border-v guide-baseline-v"></span> Baseline (V)</div>
                    <div className="legend-item"><span className="line border-v guide-dwidth"></span> DWidth</div>
                </div>
            </div>
        </div >
    );
};

export default PixelEditor;
