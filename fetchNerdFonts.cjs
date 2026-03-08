const https = require('https');
const fs = require('fs');

https.get('https://raw.githubusercontent.com/8bitmcu/NerdFont-Cheat-Sheet/refs/heads/main/nerdfont.txt', (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        // Read the existing official Unicode names
        const charNames = JSON.parse(fs.readFileSync('src/utils/charindex.json', 'utf8'));

        // Parse the nerdfont.txt
        const lines = data.split(/\r?\n/);
        let addedCount = 0;

        // Format is typically: [character] nf [category] [name]
        // OR [character] [character]... nf [category] [name]
        // The previous output showed lines like:
        // 󰹮 nf md weather_cloudy_arrow_right
        for (const line of lines) {
            const parts = line.trim().split(/\s+/);
            if (parts.length >= 3) {

                // Find the index of "nf"
                const nfIndex = parts.indexOf('nf');
                if (nfIndex !== -1 && nfIndex > 0) {
                    // The character is usually at index 0
                    const charStr = parts[0];
                    const codePoint = charStr.codePointAt(0);

                    // The name is everything after the category
                    const nameParts = parts.slice(nfIndex + 1);
                    const name = "Nerd Font: " + nameParts.join(' ');

                    if (codePoint && !charNames[codePoint]) {
                        charNames[codePoint] = name;
                        addedCount++;
                    }
                }
            }
        }

        console.log(`Added ${addedCount} Nerd Font names.`);
        fs.writeFileSync('src/utils/charindex.json', JSON.stringify(charNames, null, 2));
    });
}).on('error', (e) => {
    console.error(e);
});
