import React, { useEffect, useRef } from 'react';
import { bitmapToPixels } from '../utils/bdfParser';

const GlyphPreview = ({ glyph }) => {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (glyph && canvasRef.current) {
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            const pixels = bitmapToPixels(glyph.bitmap, glyph.bbx.width);

            const pxSize = 2;
            canvas.width = glyph.bbx.width * pxSize;
            canvas.height = glyph.bbx.height * pxSize;

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#e2e2e9';

            pixels.forEach((row, r) => {
                row.forEach((pixel, c) => {
                    if (pixel) {
                        ctx.fillRect(c * pxSize, r * pxSize, pxSize, pxSize);
                    }
                });
            });
        }
    }, [glyph, glyph?.bitmap.join('')]);

    if (!glyph) {
        return <div className="glyph-preview-canvas empty"></div>;
    }

    return (
        <div className="glyph-preview-canvas">
            <canvas ref={canvasRef} />
        </div>
    );
};

export default GlyphPreview;
