/**
 * Parses a BDF font file content into a structured JavaScript object.
 * @param {string} content - The raw string content of the BDF file.
 * @returns {object} - The parsed BDF data.
 */
export const parseBDF = (content) => {
  const lines = content.split(/\r?\n/);
  const bdf = {
    metadata: {},
    properties: {},
    glyphs: []
  };

  let currentGlyph = null;
  let inProperties = false;
  let inBitmap = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const parts = line.split(/\s+/);
    const cmd = parts[0];

    if (cmd === 'STARTFONT') {
      bdf.metadata.version = parts[1];
    } else if (cmd === 'FONT') {
      bdf.metadata.name = line.substring(5).trim();
    } else if (cmd === 'SIZE') {
      bdf.metadata.size = {
        pointSize: parseInt(parts[1]),
        xRes: parseInt(parts[2]),
        yRes: parseInt(parts[3])
      };
    } else if (cmd === 'FONTBOUNDINGBOX') {
      bdf.metadata.boundingBox = {
        width: parseInt(parts[1]) || 0,
        height: parseInt(parts[2]) || 0,
        xOffset: parseInt(parts[3]) || 0,
        yOffset: parseInt(parts[4]) || 0
      };
    } else if (cmd === 'STARTPROPERTIES') {
      inProperties = true;
    } else if (cmd === 'ENDPROPERTIES') {
      inProperties = false;
    } else if (inProperties) {
      const key = parts[0];
      const value = line.substring(key.length).trim().replace(/^"|"$/g, '');
      bdf.properties[key] = value;
    } else if (cmd === 'STARTCHAR') {
      currentGlyph = {
        name: parts[1],
        bitmap: []
      };
    } else if (cmd === 'ENCODING') {
      currentGlyph.encoding = parseInt(parts[1]);
    } else if (cmd === 'SWIDTH') {
      currentGlyph.swidth = [parseInt(parts[1]), parseInt(parts[2])];
    } else if (cmd === 'DWIDTH') {
      currentGlyph.dwidth = [parseInt(parts[1]), parseInt(parts[2])];
    } else if (cmd === 'BBX') {
      currentGlyph.bbx = {
        width: parseInt(parts[1]) || 0,
        height: parseInt(parts[2]) || 0,
        xOffset: parseInt(parts[3]) || 0,
        yOffset: parseInt(parts[4]) || 0
      };
    } else if (cmd === 'BITMAP') {
      inBitmap = true;
    } else if (cmd === 'ENDCHAR') {
      inBitmap = false;
      bdf.glyphs.push(currentGlyph);
      currentGlyph = null;
    } else if (inBitmap) {
      currentGlyph.bitmap.push(line);
    }
  }

  return bdf;
};

/**
 * Converts a hex string bitmap to a 2D array of booleans.
 * @param {string[]} bitmap - Array of hex strings.
 * @param {number} width - Width of the glyph.
 * @returns {boolean[][]} - 2D array of pixels.
 */
export const bitmapToPixels = (bitmap, width) => {
  return bitmap.map(hex => {
    let bits = '';
    // Strip whitespace to handle cases like "FF C0"
    const cleanHex = hex.replace(/\s+/g, '');
    for (const char of cleanHex) {
      bits += parseInt(char, 16).toString(2).padStart(4, '0');
    }
    // BDF Spec: BITMAP data is left-aligned within the byte(s).
    // Padding on the right with zeros to the width if the hex string was short.
    return bits.padEnd(width, '0').split('').slice(0, width).map(bit => bit === '1');
  });
};
