import charNames from './charindex.json';

export const UNICODE_BLOCKS = [
    { name: "Basic Latin", start: 0x0000, end: 0x007F },
    { name: "Latin-1 Supplement", start: 0x0080, end: 0x00FF },
    { name: "Latin Extended-A", start: 0x0100, end: 0x017F },
    { name: "Latin Extended-B", start: 0x0180, end: 0x024F },
    { name: "Greek and Coptic", start: 0x0370, end: 0x03FF },
    { name: "Cyrillic", start: 0x0400, end: 0x04FF },
    { name: "General Punctuation", start: 0x2000, end: 0x206F },
    { name: "Currency Symbols", start: 0x20A0, end: 0x20CF },
    { name: "Letterlike Symbols", start: 0x2100, end: 0x214F },
    { name: "Mathematical Operators", start: 0x2200, end: 0x22FF },
    { name: "Box Drawing", start: 0x2500, end: 0x257F },
    { name: "Block Elements", start: 0x2580, end: 0x259F },
    { name: "Geometric Shapes", start: 0x25A0, end: 0x25FF },
    { name: "Dingbats", start: 0x2700, end: 0x27BF },
    { name: "CJK Unified Ideographs", start: 0x4E00, end: 0x9FFF },
    { name: "Private Use Area", start: 0xE000, end: 0xF8FF },
    { name: "Latin ligatures", start: 0xFB00, end: 0xFB06 },
    { name: "Armenian ligatures", start: 0xFB13, end: 0xFB17 },
    { name: "Hebrew presentation forms", start: 0xFB1D, end: 0xFB4F },

    // Nerd Fonts Extensions
    { name: "NF: Pomicons", start: 0xE000, end: 0xE00A },
    { name: "NF: Powerline", start: 0xE0A0, end: 0xE0B3 }, // combines e0a0-e0a2 and e0b0-e0b3 
    { name: "NF: Powerline Extra", start: 0xE0A3, end: 0xE0D7 }, // Combines ranges up to E0D7
    { name: "NF: Symbols Original", start: 0xE5FA, end: 0xE6B2 },
    { name: "NF: Devicons", start: 0xE700, end: 0xE7C5 },
    { name: "NF: Font Awesome", start: 0xF000, end: 0xF2E0 },
    { name: "NF: Font Awesome Ext", start: 0xE200, end: 0xE2A9 },
    { name: "NF: Octicons", start: 0xF400, end: 0xF4A8 }, // Octicons main block
    { name: "NF: Font Logos", start: 0xF300, end: 0xF372 },
    { name: "NF: Power Symbols", start: 0x23FB, end: 0x2B58 }, // combined block covering 23fb-23fe, 2b58
    { name: "NF: Material Design", start: 0xF0001, end: 0xF0010 },
    { name: "NF: Weather Icons", start: 0xE300, end: 0xE3EB }
];

const BASIC_LATIN_NAMES = {
    0x0020: "Space",
    0x0021: "Exclamation mark",
    0x0022: "Quotation mark",
    0x0023: "Number sign",
    0x0024: "Dollar sign",
    0x0025: "Percent sign",
    0x0026: "Ampersand",
    0x0027: "Apostrophe",
    0x0028: "Left parenthesis",
    0x0029: "Right parenthesis",
    0x002A: "Asterisk",
    0x002B: "Plus sign",
    0x002C: "Comma",
    0x002D: "Hyphen-minus",
    0x002E: "Full stop",
    0x002F: "Slash",
    0x0030: "Digit Zero",
    0x0031: "Digit One",
    0x0032: "Digit Two",
    0x0033: "Digit Three",
    0x0034: "Digit Four",
    0x0035: "Digit Five",
    0x0036: "Digit Six",
    0x0037: "Digit Seven",
    0x0038: "Digit Eight",
    0x0039: "Digit Nine",
    0x003A: "Colon",
    0x003B: "Semicolon",
    0x003C: "Less-than sign",
    0x003D: "Equal sign",
    0x003E: "Greater-than sign",
    0x003F: "Question mark",
    0x0040: "At sign",
    0x005B: "Left square bracket",
    0x005C: "Backslash",
    0x005D: "Right square bracket",
    0x005E: "Circumflex accent",
    0x005F: "Underscore",
    0x0060: "Grave accent",
    0x007B: "Left curly bracket",
    0x007C: "Vertical line",
    0x007D: "Right curly bracket",
    0x007E: "Tilde"
};

export const getGlyphDescription = (code) => {
    if (charNames[code]) return charNames[code];
    if (code >= 0x0041 && code <= 0x005A) return `Latin Capital Letter ${String.fromCharCode(code)}`;
    if (code >= 0x0061 && code <= 0x007A) return `Latin Small Letter ${String.fromCharCode(code)}`;
    if (BASIC_LATIN_NAMES[code]) return BASIC_LATIN_NAMES[code];

    return `Unicode U+${code.toString(16).toUpperCase().padStart(4, '0')}`;
};

export const getUnicodeBlock = (code) => {
    for (const block of UNICODE_BLOCKS) {
        if (code >= block.start && code <= block.end) {
            return block.name;
        }
    }
    return "Other / Extended";
};
