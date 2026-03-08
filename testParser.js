import { parseBDF } from './src/utils/bdfParser.js';
import fs from 'fs';

try {
    const content = fs.readFileSync('c:/Users/meepmeep/Documents/Cozette.bdf', 'utf8');
    const bdf = parseBDF(content);
    console.log('Successfully parsed BDF');
    console.log('Font Name:', bdf.metadata.name);
    console.log('Total Glyphs:', bdf.glyphs.length);
    console.log('First Glyph:', JSON.stringify(bdf.glyphs[0], null, 2));
} catch (error) {
    console.error('Error parsing BDF:', error);
    process.exit(1);
}
