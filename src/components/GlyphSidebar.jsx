import React, { useState, useEffect, useMemo } from 'react';
import { Search, ChevronDown, ChevronRight, Filter } from 'lucide-react';
import GlyphPreview from './GlyphPreview';
import { getGlyphDescription, getUnicodeBlock, UNICODE_BLOCKS } from '../utils/unicodeData';

const GlyphSidebar = ({ glyphs, selectedEncoding, onSelect }) => {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all'); // 'all', 'existing', 'missing'
    const [expandedGroups, setExpandedGroups] = useState({});

    const groupedGlyphs = useMemo(() => {
        const groups = {};
        const lowerSearch = search.toLowerCase();

        const existingMap = new Map();
        glyphs.forEach((g, index) => existingMap.set(g.encoding, { ...g, originalIndex: index }));

        UNICODE_BLOCKS.forEach(block => {
            const blockGlyphs = [];
            for (let code = block.start; code <= block.end; code++) {
                const existing = existingMap.get(code);
                const exists = !!existing;

                if (filter === 'existing' && !exists) continue;
                if (filter === 'missing' && exists) continue;

                const description = getGlyphDescription(code);
                const name = exists ? existing.name : `U+${code.toString(16).toUpperCase()}`;

                if (search) {
                    if (!name.toLowerCase().includes(lowerSearch) &&
                        !code.toString().includes(search) &&
                        !description.toLowerCase().includes(lowerSearch)) {
                        continue;
                    }
                }

                blockGlyphs.push({
                    encoding: code,
                    exists,
                    name,
                    description,
                    glyph: exists ? existing : null,
                    originalIndex: exists ? existing.originalIndex : -1
                });
            }
            if (blockGlyphs.length > 0) {
                groups[block.name] = blockGlyphs;
            }
        });

        // Add "Other / Extended" for glyphs in the font but outside standard UNICODE_BLOCKS
        glyphs.forEach((g, index) => {
            const blockName = getUnicodeBlock(g.encoding);
            if (blockName === "Other / Extended") {
                if (filter === 'missing') return; // Cannot be missing if it's in the font
                const description = getGlyphDescription(g.encoding);

                if (search) {
                    if (!g.name.toLowerCase().includes(lowerSearch) &&
                        !g.encoding.toString().includes(search) &&
                        !description.toLowerCase().includes(lowerSearch)) {
                        return;
                    }
                }

                if (!groups[blockName]) groups[blockName] = [];
                // Ensure no duplicates just in case
                if (!groups[blockName].find(item => item.encoding === g.encoding)) {
                    groups[blockName].push({
                        encoding: g.encoding,
                        exists: true,
                        name: g.name,
                        description,
                        glyph: g,
                        originalIndex: index
                    });
                }
            }
        });

        return groups;
    }, [glyphs, search, filter]);

    const toggleGroup = (groupName) => {
        setExpandedGroups(prev => ({
            ...prev,
            [groupName]: !prev[groupName]
        }));
    };

    const sortedGroupNames = Object.keys(groupedGlyphs).sort((a, b) => {
        if (a === "Basic Latin") return -1;
        if (b === "Basic Latin") return 1;
        return a.localeCompare(b);
    });

    useEffect(() => {
        if (search) {
            const allExpanded = {};
            Object.keys(groupedGlyphs).forEach(name => allExpanded[name] = true);
            setExpandedGroups(allExpanded);
        } else {
            setExpandedGroups(prev => ({ "Basic Latin": true, ...prev }));
        }
    }, [search, groupedGlyphs]);

    return (
        <div className="glyph-sidebar">
            <div className="sidebar-search">
                <Search size={18} className="search-icon" />
                <input
                    type="text"
                    placeholder="Search characters..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className="sidebar-filter">
                <Filter size={16} className="filter-icon" />
                <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                    <option value="all">All Glyphs</option>
                    <option value="existing">Existing Glyphs</option>
                    <option value="missing">Missing Glyphs</option>
                </select>
            </div>

            <div className="glyph-list">
                {sortedGroupNames.map(groupName => (
                    <div key={groupName} className="glyph-group">
                        <div
                            className="group-header"
                            onClick={() => toggleGroup(groupName)}
                        >
                            {expandedGroups[groupName] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            <span className="group-name">{groupName}</span>
                            <span className="group-count">{groupedGlyphs[groupName].length}</span>
                        </div>

                        {expandedGroups[groupName] && (
                            <div className="group-items">
                                {groupedGlyphs[groupName].map((item) => (
                                    <div
                                        key={item.encoding}
                                        className={`glyph-item ${selectedEncoding === item.encoding ? 'selected' : ''} ${!item.exists ? 'missing-item' : ''}`}
                                        onClick={() => onSelect(item.encoding)}
                                    >
                                        <div className="glyph-sample-text" title="Reference Character">
                                            {String.fromCodePoint(item.encoding)}
                                        </div>
                                        <div className="glyph-preview-box">
                                            {item.exists ? <GlyphPreview glyph={item.glyph} pxSize={2} /> : <span className="empty-placeholder"></span>}
                                        </div>
                                        <div className="glyph-info">
                                            <div className="glyph-row">
                                                <span className="glyph-name">{item.name}</span>
                                                <span className="glyph-encoding">U+{item.encoding.toString(16).toUpperCase().padStart(4, '0')}</span>
                                            </div>
                                            <span className="glyph-description">{item.description}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default GlyphSidebar;
