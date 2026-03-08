import React, { useState } from 'react';
import { Settings, List, ChevronDown, ChevronRight } from 'lucide-react';

const MetadataPanel = ({ bdf, onUpdateMetadata, onUpdateProperty }) => {
    const [expanded, setExpanded] = useState({
        core: true,
        properties: true
    });

    const handleMetadataChange = (key, subkey, value) => {
        onUpdateMetadata(key, subkey, value);
    };

    const handlePropertyChange = (key, value) => {
        onUpdateProperty(key, value);
    };

    const toggle = (section) => {
        setExpanded(prev => ({ ...prev, [section]: !prev[section] }));
    };

    return (
        <div className="metadata-panel">
            {/* Core Metadata Section */}
            <div className="metadata-section">
                <div className="section-header" onClick={() => toggle('core')}>
                    {expanded.core ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <Settings size={16} />
                    <span>Core Metadata</span>
                </div>

                {expanded.core && (
                    <div className="section-content">
                        <div className="input-group">
                            <label>Font Name</label>
                            <input
                                type="text"
                                value={bdf.metadata.name || ''}
                                onChange={(e) => handleMetadataChange('name', null, e.target.value)}
                            />
                        </div>

                        <div className="input-row">
                            <div className="input-group">
                                <label>Size (pt)</label>
                                <input
                                    type="number"
                                    value={bdf.metadata.size.pointSize}
                                    onChange={(e) => handleMetadataChange('size', 'pointSize', parseInt(e.target.value))}
                                />
                            </div>
                            <div className="input-group">
                                <label>X Res</label>
                                <input
                                    type="number"
                                    value={bdf.metadata.size.xRes}
                                    onChange={(e) => handleMetadataChange('size', 'xRes', parseInt(e.target.value))}
                                />
                            </div>
                            <div className="input-group">
                                <label>Y Res</label>
                                <input
                                    type="number"
                                    value={bdf.metadata.size.yRes}
                                    onChange={(e) => handleMetadataChange('size', 'yRes', parseInt(e.target.value))}
                                />
                            </div>
                        </div>

                        <div className="input-row">
                            <div className="input-group">
                                <label>FBX W</label>
                                <input
                                    type="number"
                                    value={bdf.metadata.boundingBox.width}
                                    onChange={(e) => handleMetadataChange('boundingBox', 'width', parseInt(e.target.value))}
                                />
                            </div>
                            <div className="input-group">
                                <label>FBX H</label>
                                <input
                                    type="number"
                                    value={bdf.metadata.boundingBox.height}
                                    onChange={(e) => handleMetadataChange('boundingBox', 'height', parseInt(e.target.value))}
                                />
                            </div>
                            <div className="input-group">
                                <label>X Off</label>
                                <input
                                    type="number"
                                    value={bdf.metadata.boundingBox.xOffset}
                                    onChange={(e) => handleMetadataChange('boundingBox', 'xOffset', parseInt(e.target.value))}
                                />
                            </div>
                            <div className="input-group">
                                <label>Y Off</label>
                                <input
                                    type="number"
                                    value={bdf.metadata.boundingBox.yOffset}
                                    onChange={(e) => handleMetadataChange('boundingBox', 'yOffset', parseInt(e.target.value))}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Font Properties Section */}
            <div className="metadata-section">
                <div className="section-header" onClick={() => toggle('properties')}>
                    {expanded.properties ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <List size={16} />
                    <span>Properties (STARTPROPERTIES {Object.keys(bdf.properties).length})</span>
                </div>

                {expanded.properties && (
                    <div className="section-content scrollable-props">
                        {Object.entries(bdf.properties).map(([key, value]) => (
                            <div key={key} className="input-group">
                                <label>{key}</label>
                                <input
                                    type="text"
                                    value={value}
                                    onChange={(e) => handlePropertyChange(key, e.target.value)}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MetadataPanel;
