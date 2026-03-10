import React, { useState, useEffect } from 'react';
import { Type, Save, Download, Upload, Search, Palette, Grid3X3, Layers } from 'lucide-react';
import { parseBDF } from './utils/bdfParser';
import { exportBDF } from './utils/bdfExporter';
import GlyphSidebar from './components/GlyphSidebar';
import PixelEditor from './components/PixelEditor';
import PreviewPanel from './components/PreviewPanel';
import MetadataPanel from './components/MetadataPanel';
import TextSelectorPanel from './components/TextSelectorPanel';
import MergeModal from './components/MergeModal';
import { getGlyphDescription } from './utils/unicodeData';

function App() {
  const [bdf, setBdf] = useState(null);
  const [selectedEncoding, setSelectedEncoding] = useState(null);
  const [virtualGlyph, setVirtualGlyph] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [mergeCandidateBdf, setMergeCandidateBdf] = useState(null);

  // Handle file drop
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.bdf') || file.type === '')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target.result;
        const parsed = parseBDF(content);
        setBdf(parsed);
        setSelectedEncoding(parsed.glyphs[0]?.encoding || 0);
        setVirtualGlyph(null);
      };
      reader.readAsText(file);
    }
  };

  const handleExport = () => {
    if (!bdf) return;
    const content = exportBDF(bdf);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bdf.properties.FAMILY_NAME || 'font'}.bdf`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const handleMergeFont = (e) => {
    const file = e.target.files[0];
    if (!file || !bdf) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      try {
        const parsed = parseBDF(content);
        setMergeCandidateBdf(parsed);
      } catch (err) {
        alert('Failed to parse the font file for merging.');
        console.error(err);
      }

      // Reset input so the same file can be selected again if needed
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleMergeConfirm = (selectedDwidths) => {
    if (!mergeCandidateBdf || !bdf) return;

    // Find existing encodings to prevent overwrite
    const existingEncodings = new Set(bdf.glyphs.map(g => g.encoding));

    // Filter incoming glyphs to selected DWIDTHs and only new encodings
    const newGlyphs = mergeCandidateBdf.glyphs.filter(g => {
      const gDwidth = g.dwidth && g.dwidth[0] !== undefined ? g.dwidth[0] : null;
      return selectedDwidths.includes(gDwidth) && !existingEncodings.has(g.encoding);
    });

    if (newGlyphs.length > 0) {
      const updatedBdf = {
        ...bdf,
        glyphs: [...bdf.glyphs, ...newGlyphs]
      };
      setBdf(updatedBdf);
      alert(`Successfully merged ${newGlyphs.length} new glyphs.`);
    } else {
      alert('No new unique glyphs found for the selected options.');
    }

    setMergeCandidateBdf(null);
  };

  const handleMergeCancel = () => {
    setMergeCandidateBdf(null);
  };

  const updateGlyph = (newBitmap) => {
    if (!bdf) return;

    // Check if we are updating a virtual glyph
    if (virtualGlyph && virtualGlyph.encoding === selectedEncoding) {
      const committedGlyph = { ...virtualGlyph, bitmap: newBitmap };
      const newBdf = {
        ...bdf,
        glyphs: [...bdf.glyphs, committedGlyph]
      };
      setBdf(newBdf);
      setVirtualGlyph(null);
      return;
    }

    const newBdf = { ...bdf };
    const newGlyphs = [...newBdf.glyphs];
    const index = newGlyphs.findIndex(g => g.encoding === selectedEncoding);
    if (index === -1) return;

    const newGlyph = { ...newGlyphs[index] };
    newGlyph.bitmap = newBitmap;
    newGlyphs[index] = newGlyph;

    newBdf.glyphs = newGlyphs;
    setBdf(newBdf);
  };

  const updateGlyphBbx = (newBbx) => {
    if (!bdf) return;

    const glyph = virtualGlyph && virtualGlyph.encoding === selectedEncoding
      ? { ...virtualGlyph }
      : { ...bdf.glyphs.find(g => g.encoding === selectedEncoding) };

    if (!glyph.encoding) return;

    // We need to reformat the bitmap data to match the new width and height
    const oldWidth = glyph.bbx.width;
    const newWidth = newBbx.width;
    const oldHeight = glyph.bbx.height;
    const newHeight = newBbx.height;

    let newBitmap = [];

    for (let r = 0; r < newHeight; r++) {
      if (r < oldHeight) {
        // Line exists, need to potentially pad or truncate based on new width
        // Convert hex to bits character-by-character to ensure left-alignment
        let bits = "";
        const hex = glyph.bitmap[r];
        for (const char of hex) {
          bits += parseInt(char, 16).toString(2).padStart(4, '0');
        }

        // Pad bits to the left-aligned byte boundary of the old width for truncation/padding
        const oldByteAlignedWidth = Math.ceil(oldWidth / 8) * 8;
        bits = bits.padEnd(oldByteAlignedWidth, '0');

        // Truncate to exact old width
        bits = bits.substring(0, oldWidth);

        if (newWidth > oldWidth) {
          bits = bits.padEnd(newWidth, '0');
        } else {
          bits = bits.substring(0, newWidth);
        }

        // Pad to byte boundary and convert back to hex
        let resHex = "";
        const newByteAlignedWidth = Math.ceil(newWidth / 8) * 8;
        const paddedBits = bits.padEnd(newByteAlignedWidth, '0');

        for (let i = 0; i < paddedBits.length; i += 4) {
          const chunk = paddedBits.slice(i, i + 4);
          resHex += parseInt(chunk, 2).toString(16).toUpperCase();
        }
        newBitmap.push(resHex);
      } else {
        // Extra height added, fill with zeros for each required byte
        const newByteAlignedWidth = Math.ceil(newWidth / 8) * 8;
        const resHex = "0".repeat(newByteAlignedWidth / 4);
        newBitmap.push(resHex);
      }
    }

    glyph.bbx = newBbx;
    glyph.bitmap = newBitmap;

    if (virtualGlyph && virtualGlyph.encoding === selectedEncoding) {
      setVirtualGlyph(glyph);
    } else {
      const newBdf = { ...bdf };
      const index = newBdf.glyphs.findIndex(g => g.encoding === selectedEncoding);
      if (index !== -1) {
        newBdf.glyphs[index] = glyph;
        setBdf(newBdf);
      }
    }
  };

  const loadSampleFont = async () => {
    try {
      const response = await fetch('/src/assets/6x13.bdf');
      if (!response.ok) throw new Error('Failed to fetch sample font');
      const content = await response.text();
      const parsed = parseBDF(content);
      setBdf(parsed);
      setSelectedEncoding(parsed.glyphs[0]?.encoding || 0);
      setVirtualGlyph(null);
    } catch (err) {
      console.error(err);
      alert('Failed to load sample font: ' + err.message);
    }
  };

  const updateMetadata = (key, subkey, value) => {
    if (!bdf) return;
    const newBdf = { ...bdf };
    if (subkey) {
      newBdf.metadata[key][subkey] = value;
    } else {
      newBdf.metadata[key] = value;
    }
    setBdf(newBdf);
  };

  const updateProperty = (key, value) => {
    if (!bdf) return;
    const newBdf = { ...bdf };
    newBdf.properties[key] = value;
    setBdf(newBdf);
  };

  const handleSelectGlyph = (encoding) => {
    if (!bdf) return;

    const index = bdf.glyphs.findIndex(g => g.encoding === encoding);

    if (index === -1) {
      // Create a virtual glyph that isn't committed to bdf.glyphs yet
      const { width, height, xOffset, yOffset } = bdf.metadata.boundingBox;
      const hexWidth = Math.ceil(width / 8) * 2;
      const emptyLine = "0".repeat(hexWidth);
      const bitmap = Array(height).fill(emptyLine);

      const newGlyph = {
        name: getGlyphDescription(encoding) || `char${encoding}`,
        encoding: encoding,
        swidth: [0, 0],
        dwidth: [width, 0],
        bbx: { width, height, xOffset, yOffset },
        bitmap: bitmap
      };

      setVirtualGlyph(newGlyph);
    } else {
      setVirtualGlyph(null);
    }

    setSelectedEncoding(encoding);
  };

  const selectedGlyph = virtualGlyph && virtualGlyph.encoding === selectedEncoding
    ? virtualGlyph
    : bdf?.glyphs.find(g => g.encoding === selectedEncoding);

  return (
    <div
      className={`app-container ${isDragging ? 'dragging' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <header className="header">
        <div className="logo">
          <Type size={28} />
          <span>BDF Editor</span>
        </div>

        <div className="header-actions" style={{ display: 'flex', gap: '12px' }}>
          <label className="btn-secondary" style={{ cursor: 'pointer', margin: 0 }}>
            <Upload size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Open BDF
            <input
              type="file"
              accept=".bdf"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files[0]) {
                  const reader = new FileReader();
                  reader.onload = (event) => {
                    const parsed = parseBDF(event.target.result);
                    setBdf(parsed);
                    setSelectedEncoding(parsed.glyphs[0]?.encoding || 0);
                    setVirtualGlyph(null);
                  };
                  reader.readAsText(e.target.files[0]);
                }
              }}
            />
          </label>

          <label className={`btn-secondary ${!bdf ? 'disabled' : ''}`} style={{ cursor: bdf ? 'pointer' : 'not-allowed', opacity: bdf ? 1 : 0.5, margin: 0 }}>
            <Layers size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Merge Font
            <input
              type="file"
              accept=".bdf"
              style={{ display: 'none' }}
              onChange={handleMergeFont}
              disabled={!bdf}
            />
          </label>

          <button className="btn-primary" onClick={handleExport} disabled={!bdf}>
            <Download size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Export
          </button>
        </div>
      </header>

      {mergeCandidateBdf && (
        <MergeModal
          mergeCandidateBdf={mergeCandidateBdf}
          onMerge={handleMergeConfirm}
          onCancel={handleMergeCancel}
        />
      )}

      {bdf ? (
        <>
          <aside className="sidebar">
            <GlyphSidebar
              glyphs={bdf.glyphs}
              selectedEncoding={selectedEncoding}
              onSelect={handleSelectGlyph}
              fontBoundingBox={bdf.metadata.boundingBox}
            />
          </aside>

          <main className="main-content">
            <TextSelectorPanel
              bdf={bdf}
              selectedEncoding={selectedEncoding}
              onSelect={handleSelectGlyph}
            />
            <div className="editor-card">
              <PixelEditor
                key={`${bdf.properties.FONT || 'font'}-${selectedGlyph?.encoding || 'none'}-${bdf.metadata.boundingBox.width}x${bdf.metadata.boundingBox.height}`}
                glyph={selectedGlyph}
                fontBoundingBox={bdf.metadata.boundingBox}
                properties={bdf.properties}
                onUpdate={updateGlyph}
                onUpdateBbx={updateGlyphBbx}
              />
            </div>
          </main>

          <aside className="right-panel">
            <PreviewPanel bdf={bdf} />
            <MetadataPanel
              bdf={bdf}
              onUpdateMetadata={updateMetadata}
              onUpdateProperty={updateProperty}
            />
          </aside>
        </>
      ) : (
        <div className="welcome-screen">
          <div className="drop-zone">
            <div className="drop-icon">
              <Upload size={48} />
            </div>
            <h2>Drop your BDF file here</h2>
            <p>or click to browse from your computer</p>
            <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
              <button className="btn-secondary" onClick={(e) => {
                e.stopPropagation();
                loadSampleFont();
              }}>
                <Type size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Load Sample Font (6x13.bdf)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
