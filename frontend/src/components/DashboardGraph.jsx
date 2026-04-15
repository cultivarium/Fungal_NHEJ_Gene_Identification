
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api/config';
import { motion } from 'framer-motion';

const DashboardGraph = ({ onSelect }) => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/api/literature`);

                // Parse value - returns number, special string, or null
                const parseValue = (val) => {
                    if (!val) return null;
                    const cleaned = val.toString().toLowerCase().trim();
                    if (cleaned === 'not reported' || cleaned === '') return null;
                    if (cleaned === 'lethal') return 'lethal';
                    if (cleaned === 'no change') return 'no_change';
                    if (cleaned === 'increase') return 'increase';
                    // Remove <, >, %, spaces for numeric values
                    const numCleaned = val.toString().replace(/[<>%]/g, '').trim();
                    const num = parseFloat(numCleaned);
                    return isNaN(num) ? null : num;
                };

                const processed = response.data
                    .map(d => ({
                        ...d,
                        wt: parseValue(d.wt_rate),
                        delta: parseValue(d.ku_delta_rate),
                        url: d.paper_url,
                        genome_accession: d.genome_accession
                    }))
                    // Include: entries with BOTH numeric values, OR lethal/no_change in delta
                    .filter(d => {
                        const deltaIsSpecial = d.delta === 'lethal' || d.delta === 'no_change';
                        const bothNumeric = typeof d.wt === 'number' && typeof d.delta === 'number';
                        return deltaIsSpecial || bothNumeric;
                    })
                    // Sort: numeric by delta descending, then lethal/no_change at bottom
                    .sort((a, b) => {
                        const aIsSpecial = a.delta === 'lethal' || a.delta === 'no_change';
                        const bIsSpecial = b.delta === 'lethal' || b.delta === 'no_change';
                        // Numeric values first, special values at bottom
                        if (!aIsSpecial && bIsSpecial) return -1;
                        if (aIsSpecial && !bIsSpecial) return 1;
                        // If both special, lethal before no_change
                        if (aIsSpecial && bIsSpecial) {
                            if (a.delta === 'lethal' && b.delta !== 'lethal') return -1;
                            if (b.delta === 'lethal' && a.delta !== 'lethal') return 1;
                            return 0;
                        }
                        // Both numeric - sort by delta descending
                        return b.delta - a.delta;
                    });

                setData(processed);
            } catch (err) {
                console.error("Failed to load graph data", err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) return <div className="h-64 flex items-center justify-center text-secondary text-xs uppercase tracking-widest bg-white rounded-xl border border-subtle">Loading Graph...</div>;
    if (!data.length) return <div className="h-64 flex items-center justify-center text-secondary text-xs uppercase tracking-widest bg-white rounded-xl border border-subtle">No Graph Data Available</div>;

    // SVG Dimensions
    const rowHeight = 22;
    const headerHeight = 25;
    const footerHeight = 50;
    const width = 600;
    const height = (data.length * rowHeight) + headerHeight + footerHeight;
    const padding = { left: 180, right: 30, top: headerHeight, bottom: footerHeight };

    const xScale = (val) => padding.left + (val / 100) * (width - padding.left - padding.right);

    return (
        <div className="bg-white rounded-xl border border-subtle shadow-sm overflow-hidden w-full">
            <div className="bg-surface px-6 py-4 border-b border-subtle flex items-center justify-between">
                <h3 className="font-serif text-lg text-primary"><span className="italic">Ku</span> knockouts in the literature</h3>
                <div className="flex gap-4 text-[10px] uppercase tracking-widest font-mono">
                    <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>
                        <span>WT</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-600"></div>
                        <span>ΔKu</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 bg-rose-600 rotate-45"></div>
                        <span>Lethal</span>
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto">
                <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="min-w-[500px]">
                    {/* Grid lines */}
                    {[0, 20, 40, 60, 80, 100].map(tick => (
                        <g key={tick}>
                            <line
                                x1={xScale(tick)}
                                y1={padding.top}
                                x2={xScale(tick)}
                                y2={height - padding.bottom}
                                stroke="#e5e7eb"
                                strokeWidth="1"
                                strokeDasharray="4 4"
                            />
                            <text
                                x={xScale(tick)}
                                y={height - padding.bottom + 15}
                                textAnchor="middle"
                                className="fill-secondary text-[10px] font-mono"
                            >
                                {tick}%
                            </text>
                        </g>
                    ))}

                    {/* Data Rows */}
                    {data.map((item, idx) => {
                        const y = padding.top + (idx * rowHeight) + (rowHeight / 2);
                        const wtIsNum = typeof item.wt === 'number';
                        const deltaIsNum = typeof item.delta === 'number';
                        const xWt = wtIsNum ? xScale(item.wt) : null;
                        const xDelta = deltaIsNum ? xScale(item.delta) : null;

                        // Special case flags
                        const isLethal = item.delta === 'lethal';
                        const isNoChange = item.delta === 'no_change';

                        return (
                            <motion.g
                                key={idx}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.03 }}
                                className="group cursor-pointer"
                                onClick={() => {
                                    if (item.genome_accession && onSelect) {
                                        onSelect(item.genome_accession);
                                    } else {
                                        window.open(item.url, '_blank');
                                    }
                                }}
                            >
                                <title>{item.title}</title>
                                {/* Hover Background */}
                                <rect
                                    x="0" y={y - rowHeight / 2} width={width} height={rowHeight}
                                    className="fill-transparent group-hover:fill-accent/5 transition-colors"
                                />

                                {/* Species label */}
                                <text
                                    x={padding.left - 10}
                                    y={y + 4}
                                    textAnchor="end"
                                    className="fill-primary text-[11px] font-sans group-hover:underline group-hover:fill-accent transition-colors"
                                >
                                    {item.species}
                                </text>

                                {/* Lethal indicator */}
                                {isLethal && (
                                    <>
                                        {/* WT dot if available */}
                                        {xWt && <circle cx={xWt} cy={y} r="4" className="fill-blue-600" />}
                                        {/* Lethal diamond at right edge */}
                                        <rect
                                            x={width - padding.right - 20}
                                            y={y - 5}
                                            width="10"
                                            height="10"
                                            className="fill-rose-600 rotate-45"
                                            style={{ transformOrigin: `${width - padding.right - 15}px ${y}px` }}
                                        />
                                        <text
                                            x={padding.left + 10}
                                            y={y + 4}
                                            textAnchor="start"
                                            className="fill-rose-600 text-[9px] font-semibold uppercase"
                                        >
                                            Lethal
                                        </text>
                                        {/* Connector line from WT to lethal label */}
                                        {xWt && (
                                            <line
                                                x1={xWt}
                                                y1={y}
                                                x2={width - padding.right - 40}
                                                y2={y}
                                                stroke="#f43f5e"
                                                strokeWidth="1.5"
                                                strokeDasharray="3 2"
                                            />
                                        )}
                                    </>
                                )}

                                {/* No change indicator */}
                                {isNoChange && (
                                    <>
                                        {/* WT dot if available */}
                                        {xWt && <circle cx={xWt} cy={y} r="4" className="fill-blue-600" />}
                                        <text
                                            x={padding.left + 10}
                                            y={y + 4}
                                            textAnchor="start"
                                            className="fill-amber-600 text-[9px] font-semibold italic"
                                        >
                                            No change
                                        </text>
                                    </>
                                )}

                                {/* Normal numeric values */}
                                {deltaIsNum && !isLethal && !isNoChange && (
                                    <>
                                        {/* Connector Line */}
                                        {xWt && xDelta && (
                                            <line
                                                x1={xWt}
                                                y1={y}
                                                x2={xDelta}
                                                y2={y}
                                                stroke="#9ca3af"
                                                strokeWidth="1.5"
                                                markerEnd="url(#arrow)"
                                                className="group-hover:stroke-accent transition-colors"
                                            />
                                        )}
                                        {/* Dots */}
                                        {xWt && <circle cx={xWt} cy={y} r="4" className="fill-blue-600 transition-all" />}
                                        {xDelta && <circle cx={xDelta} cy={y} r="4" className="fill-red-600 transition-all" />}
                                    </>
                                )}

                            </motion.g>
                        );
                    })}

                    {/* X Axis Label */}
                    <text
                        x={(width - padding.left) / 2 + padding.left}
                        y={height - 10}
                        textAnchor="middle"
                        className="fill-primary text-xs font-semibold uppercase tracking-wider"
                    >
                        HR Efficiency (%)
                    </text>

                    {/* Arrow Marker Definition */}
                    <defs>
                        <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                            <path d="M0,0 L0,6 L6,3 z" fill="#9ca3af" />
                        </marker>
                    </defs>
                </svg>
            </div>
        </div>
    );
};

export default DashboardGraph;
