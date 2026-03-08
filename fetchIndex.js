const https = require('https');
const fs = require('fs');

https.get('https://www.unicode.org/charts/charindex.html', (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        const lines = data.split(/\r?\n/);
        const map = {};

        // We want to extract definitions like:
        // A ACUTE, LATIN CAPITAL LETTER <a href="PDF/U0080.pdf">00C1</a>

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const linkMatch = line.match(/<a href="PDF\/U[0-9A-F]+\.pdf">([0-9A-F]{4,6})<\/a>/);
            if (linkMatch) {
                const code = linkMatch[1];
                let namePart = line.substring(0, linkMatch.index).trim();
                namePart = namePart.replace(/<[^>]+>/g, '').trim();
                namePart = namePart.replace(/&nbsp;/g, ' ').trim();

                // sometimes there's a comment in the middle or other stuff.
                if (namePart && !map[code]) {
                    map[code] = namePart;
                }
            }
        }

        console.log(`Parsed ${Object.keys(map).length} names.`);
        fs.writeFileSync('charindex.json', JSON.stringify(map, null, 2));
    });
}).on('error', (e) => {
    console.error(e);
});
