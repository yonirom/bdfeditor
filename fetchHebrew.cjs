const https = require('https');
const fs = require('fs');

https.get('https://www.unicode.org/Public/UCD/latest/ucd/UnicodeData.txt', (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        const charNames = JSON.parse(fs.readFileSync('src/utils/charindex.json', 'utf8'));

        const lines = data.split(/\r?\n/);
        let addedCount = 0;

        for (const line of lines) {
            if (!line) continue;
            const parts = line.split(';');
            const hexStr = parts[0];
            const name = parts[1];

            if (/^FB[0-4][0-9A-F]$/i.test(hexStr)) {
                const code = parseInt(hexStr, 16);
                // Only overwrite if it's missing or an overarching block name
                if (!charNames[code] || charNames[code] === 'Hebrew Presentation Forms') {
                    charNames[code] = name;
                    addedCount++;
                }
            }
        }

        console.log(`Added ${addedCount} Alphabetic Presentation Forms names.`);
        fs.writeFileSync('src/utils/charindex.json', JSON.stringify(charNames, null, 2));
    });
}).on('error', (e) => {
    console.error(e);
});
