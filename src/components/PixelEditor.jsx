import React, { useState, useEffect, useRef } from 'react';
import { MousePointer2, Crop } from 'lucide-react';
import { bitmapToPixels } from '../utils/bdfParser';
import { getGlyphDescription } from '../utils/unicodeData';

const PixelEditor = ({ glyph, fontBoundingBox, properties, onUpdate, onUpdateBbx }) => {
    const [localBbx, setLocalBbx] = useState(glyph.bbx);
    const [fbxGrid, setFbxGrid] = useState(() => {
        if (glyph) {
            const { width: gw, height: gh } = glyph.bbx;
            const grid = Array(gh).fill(null).map(() => Array(gw).fill(false));
            const glyphPixels = bitmapToPixels(glyph.bitmap, gw);

            for (let r = 0; r < gh; r++) {
                for (let c = 0; c < gw; c++) {
                    grid[r][c] = glyphPixels[r][c];
                }
            }
            return grid;
        }
        return [];
    });
    const [isDirty, setIsDirty] = useState(false);
    const [isDrawing, setIsDrawing] = useState(false);
    const [drawMode, setDrawMode] = useState(true);

    // BBX Drag State
    const [isEditBoxMode, setIsEditBoxMode] = useState(false);
    const [boxDragStart, setBoxDragStart] = useState(null);
    const [boxDragCurrent, setBoxDragCurrent] = useState(null);

    const canvasRef = useRef(null);

    // Update real-time pixel-perfect preview
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !fbxGrid || fbxGrid.length === 0) return;

        const ctx = canvas.getContext('2d');
        const { width, height } = localBbx;

        // Clear and resize if needed
        canvas.width = width;
        canvas.height = height;

        const imageData = ctx.createImageData(width, height);
        const data = imageData.data;

        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                const idx = (r * width + c) * 4;
                const active = fbxGrid[r][c];
                // Use CSS variable values if possible, for now hardcode to white/black or theme colors
                // Since this is pixel-perfect, we'll use white for active and transparent for inactive
                data[idx] = active ? 255 : 0;     // R
                data[idx + 1] = active ? 255 : 0;   // G
                data[idx + 2] = active ? 255 : 0;   // B
                data[idx + 3] = active ? 255 : 0;   // A (opaque or transparent)
            }
        }
        ctx.putImageData(imageData, 0, 0);
    }, [fbxGrid, localBbx.width, localBbx.height]);

    useEffect(() => {
        if (glyph) {
            setLocalBbx(glyph.bbx);
            const { width: gw, height: gh } = glyph.bbx;
            const grid = Array(gh).fill(null).map(() => Array(gw).fill(false));
            const glyphPixels = bitmapToPixels(glyph.bitmap, gw);

            for (let r = 0; r < gh; r++) {
                for (let c = 0; c < gw; c++) {
                    grid[r][c] = glyphPixels[r][c];
                }
            }
            setFbxGrid(grid);
            setIsDirty(false);
        }
    }, [glyph, glyph.bitmap]);

    // Re-generate grid when local bounding box dimensions change
    useEffect(() => {
        if (!fbxGrid || fbxGrid.length === 0) return;

        const { width: newW, height: newH } = localBbx;
        const oldH = fbxGrid.length;
        const oldW = fbxGrid[0].length;

        if (newW !== oldW || newH !== oldH) {
            const newGrid = Array(newH).fill(null).map((_, r) =>
                Array(newW).fill(null).map((_, c) => {
                    if (r < oldH && c < oldW) {
                        return fbxGrid[r][c];
                    }
                    return false;
                })
            );
            setFbxGrid(newGrid);
        }
    }, [localBbx.width, localBbx.height]);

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

            const { width: gw, height: gh, xOffset: gx, yOffset: gy } = localBbx;
            const { height: FH, yOffset: FY } = fontBoundingBox;

            const newGw = maxC - minC + 1;
            const newGh = maxR - minR + 1;

            // Calculate starting Y in font coordinates
            const oldStartY = (FH + FY) - (gh + gy);
            const newStartY = oldStartY + minR;

            const newGx = gx + minC;
            const newGy = (FH + FY) - newStartY - newGh;

            if (newGw > 0 && newGh > 0) {
                setLocalBbx({ width: newGw, height: newGh, xOffset: newGx, yOffset: newGy });
                setIsDirty(true);
            }

            setBoxDragStart(null);
            setBoxDragCurrent(null);
        }
    };

    const togglePixel = (row, col, mode) => {
        const newGrid = [...fbxGrid.map(r => [...r])];
        newGrid[row][col] = mode;
        setFbxGrid(newGrid);
        setIsDirty(true);
    };

    const handleSave = () => {
        const { width: gw, height: gh } = localBbx;
        const newBitmap = [];
        for (let r = 0; r < gh; r++) {
            let rowBits = "";
            for (let c = 0; c < gw; c++) {
                rowBits += fbxGrid[r][c] ? '1' : '0';
            }

            let hex = "";
            for (let i = 0; i < rowBits.length; i += 4) {
                const chunk = rowBits.slice(i, i + 4).padEnd(4, '0');
                hex += parseInt(chunk, 2).toString(16).toUpperCase();
            }
            // BDF spec: The hex string must be an even number of characters (byte-aligned)
            if (hex.length % 2 !== 0) {
                hex += '0';
            }
            newBitmap.push(hex);
        }

        onUpdate(newBitmap);
        if (JSON.stringify(localBbx) !== JSON.stringify(glyph.bbx)) {
            onUpdateBbx(localBbx);
        }
        setIsDirty(false);
    };

    const handleDiscard = () => {
        setLocalBbx(glyph.bbx);
        const { width: gw, height: gh } = glyph.bbx;
        const grid = Array(gh).fill(null).map(() => Array(gw).fill(false));
        const glyphPixels = bitmapToPixels(glyph.bitmap, gw);

        for (let r = 0; r < gh; r++) {
            for (let c = 0; c < gw; c++) {
                grid[r][c] = glyphPixels[r][c];
            }
        }
        setFbxGrid(grid);
        setIsDirty(false);
    };

    if (!glyph || !fontBoundingBox || fbxGrid.length === 0) return null;

    const { width: FW, height: FH, xOffset: FX, yOffset: FY } = fontBoundingBox;
    const { width: gw, height: gh, xOffset: gx, yOffset: gy } = localBbx;

    // Calculate guides in local grid coordinates
    const startY = (FH + FY) - (gh + gy);
    const startX = gx - FX;

    const baselineRow = (FH + FY) - startY;
    const verticalBaseline = -startX;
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
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', minWidth: '64px' }} title="Pixel Perfect Preview (1:1)">
                    <div style={{
                        width: '48px',
                        height: '48px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'var(--bg-main)',
                        borderRadius: '6px',
                        border: '1px solid var(--border-subtle)',
                        overflow: 'hidden'
                    }}>
                        <canvas
                            ref={canvasRef}
                            style={{
                                imageRendering: 'pixelated',
                                display: 'block'
                            }}
                        />
                    </div>
                    <span style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: '600' }}>1:1 Preview</span>
                </div>
                <div className="editor-info-text">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3>{glyph.name} ({getGlyphDescription(glyph.encoding)})</h3>
                        {isDirty && (
                            <div className="action-buttons" style={{ display: 'flex', gap: '8px' }}>
                                <button
                                    onClick={handleDiscard}
                                    style={{ padding: '4px 12px', borderRadius: '4px', border: '1px solid var(--border-subtle)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8125rem' }}
                                >Discard</button>
                                <button
                                    onClick={handleSave}
                                    style={{ padding: '4px 16px', borderRadius: '4px', border: 'none', background: 'var(--accent-primary)', color: '#fff', cursor: 'pointer', fontSize: '0.8125rem', fontWeight: '500' }}
                                >Save Changes</button>
                            </div>
                        )}
                    </div>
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
                                onChange={(e) => {
                                    setLocalBbx({ ...localBbx, width: parseInt(e.target.value) || 0 });
                                    setIsDirty(true);
                                }}
                                style={{ width: '48px', padding: '2px 4px', background: 'var(--bg-main)', border: '1px solid var(--border-subtle)', color: 'var(--text-main)', borderRadius: '4px', fontSize: '0.75rem' }}
                                title="Width"
                            />
                            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>x</span>
                            <input
                                type="number"
                                value={gh}
                                onChange={(e) => {
                                    setLocalBbx({ ...localBbx, height: parseInt(e.target.value) || 0 });
                                    setIsDirty(true);
                                }}
                                style={{ width: '48px', padding: '2px 4px', background: 'var(--bg-main)', border: '1px solid var(--border-subtle)', color: 'var(--text-main)', borderRadius: '4px', fontSize: '0.75rem' }}
                                title="Height"
                            />
                        </div>
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>at</span>
                        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <input
                                type="number"
                                value={gx}
                                onChange={(e) => {
                                    setLocalBbx({ ...localBbx, xOffset: parseInt(e.target.value) || 0 });
                                    setIsDirty(true);
                                }}
                                style={{ width: '48px', padding: '2px 4px', background: 'var(--bg-main)', border: '1px solid var(--border-subtle)', color: 'var(--text-main)', borderRadius: '4px', fontSize: '0.75rem' }}
                                title="X Offset"
                            />
                            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>,</span>
                            <input
                                type="number"
                                value={gy}
                                onChange={(e) => {
                                    setLocalBbx({ ...localBbx, yOffset: parseInt(e.target.value) || 0 });
                                    setIsDirty(true);
                                }}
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
                        gridTemplateColumns: `repeat(${gw}, 16px)`,
                        width: 'max-content'
                    }}
                    onMouseUp={handleMouseUp}
                >
                    {fbxGrid.map((row, rIdx) =>
                        row.map((pixel, cIdx) => {
                            let isInsideDragBox = false;
                            if (isEditBoxMode && boxDragStart && boxDragCurrent) {
                                const minR = Math.min(boxDragStart.row, boxDragCurrent.row);
                                const maxR = Math.max(boxDragStart.row, boxDragCurrent.row);
                                const minC = Math.min(boxDragStart.col, boxDragCurrent.col);
                                const maxC = Math.max(boxDragStart.col, boxDragCurrent.col);
                                isInsideDragBox = rIdx >= minR && rIdx <= maxR && cIdx >= minC && cIdx <= maxC;
                            }

                            const classes = ["pixel"];
                            if (pixel) classes.push("active");
                            classes.push("glyph-area");

                            if (isInsideDragBox) classes.push("drag-box-area");

                            // Render guides if they fall within the glyph box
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
