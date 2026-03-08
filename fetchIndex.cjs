const https = require('https');
const fs = require('fs');

https.get('https://www.unicode.org/charts/charindex.html', (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        const lines = data.split(/\r?\n/);
        const map = {};

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const linkMatch = line.match(/<a href="PDF\/U[0-9A-F]+\.pdf">([0-9A-F]{4,6})<\/a>/);
            if (linkMatch) {
                const codeStr = linkMatch[1];
                const code = parseInt(codeStr, 16);

                let namePart = line.substring(0, linkMatch.index).trim();
                namePart = namePart.replace(/<[^>]+>/g, '').trim();
                namePart = namePart.replace(/&nbsp;/g, ' ').trim();

                if (namePart && !map[code]) {
                    map[code] = namePart;
                }
            }
        }

        console.log(`Parsed ${Object.keys(map).length} names.`);
        fs.writeFileSync('src/utils/charindex.json', JSON.stringify(map, null, 2));
    });
}).on('error', (e) => {
    console.error(e);
});
