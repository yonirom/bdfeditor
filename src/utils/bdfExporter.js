/**
 * Converts a structured BDF object back into a BDF font file string.
 * @param {object} bdf - The parsed BDF data.
 * @returns {string} - The raw BDF string.
 */
export const exportBDF = (bdf) => {
    let lines = [];

    lines.push(`STARTFONT ${bdf.metadata.version}`);
    lines.push(`FONT ${bdf.metadata.name}`);
    lines.push(`SIZE ${bdf.metadata.size.pointSize} ${bdf.metadata.size.xRes} ${bdf.metadata.size.yRes}`);
    lines.push(`FONTBOUNDINGBOX ${bdf.metadata.boundingBox.width} ${bdf.metadata.boundingBox.height} ${bdf.metadata.boundingBox.xOffset} ${bdf.metadata.boundingBox.yOffset}`);

    const propKeys = Object.keys(bdf.properties);
    lines.push(`STARTPROPERTIES ${propKeys.length}`);
    propKeys.forEach(key => {
        let value = bdf.properties[key];
        if (isNaN(value) || key.includes('NAME') || key.includes('COPYRIGHT') || key.includes('FOUNDRY') || key.includes('FAMILY')) {
            value = `"${value}"`;
        }
        lines.push(`${key} ${value}`);
    });
    lines.push('ENDPROPERTIES');

    lines.push(`CHARS ${bdf.glyphs.length}`);

    bdf.glyphs.forEach(glyph => {
        lines.push(`STARTCHAR ${glyph.name}`);
        lines.push(`ENCODING ${glyph.encoding}`);
        lines.push(`SWIDTH ${glyph.swidth[0]} ${glyph.swidth[1]}`);
        lines.push(`DWIDTH ${glyph.dwidth[0]} ${glyph.dwidth[1]}`);
        lines.push(`BBX ${glyph.bbx.width} ${glyph.bbx.height} ${glyph.bbx.xOffset} ${glyph.bbx.yOffset}`);
        lines.push('BITMAP');
        glyph.bitmap.forEach(hex => lines.push(hex));
        lines.push('ENDCHAR');
    });

    lines.push('ENDFONT');

    return lines.join('\n');
};
