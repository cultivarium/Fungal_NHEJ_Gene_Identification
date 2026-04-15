import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api/config';
import {
    Search,
    Filter,
    ExternalLink,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    ChevronUp,
    BookOpen,
    FlaskConical,
    TrendingUp,
    AlertTriangle,
    X,
    Ruler,
    Info
} from 'lucide-react';

/**
 * Parse rate value to number, handling various formats
 */
const parseRate = (rate) => {
    if (!rate || rate === 'nan' || rate === 'NaN') return null;
    const cleaned = String(rate).replace('%', '').trim().toLowerCase();
    if (cleaned === 'no change') return 'no_change';
    if (cleaned === 'lethal') return 'lethal';
    if (cleaned === 'increase') return 'increase';
    if (cleaned === 'not reported' || cleaned === '') return null;
    const num = parseFloat(cleaned);
    if (isNaN(num)) return null;
    return num;
};

/**
 * Format rate for display with ~ prefix for approximate values
 */
const formatRate = (rate) => {
    if (rate === null) return '—';
    if (rate === 'no_change') return 'No change';
    if (rate === 'lethal') return 'Lethal';
    if (rate === 'increase') return 'Increase';
    return `~${rate.toFixed(1)}%`;
};

/**
 * Parse homology length to get numeric value for visualization
 */
const parseHomologyLength = (value) => {
    if (!value || value === '') return null;
    // Handle ranges like "500-1000" - extract max
    if (value.includes('-')) {
        const parts = value.split('-');
        const nums = parts.map(p => parseFloat(p.replace(/[^0-9.]/g, '')));
        return Math.max(...nums.filter(n => !isNaN(n)));
    }
    // Handle comma-separated values like "500, 927, 1000"
    if (value.includes(',')) {
        const parts = value.split(',');
        const nums = parts.map(p => parseFloat(p.replace(/[^0-9.]/g, '')));
        return Math.max(...nums.filter(n => !isNaN(n)));
    }
    const num = parseFloat(value.replace(/[^0-9.]/g, ''));
    return isNaN(num) ? null : num;
};

/**
 * Homology Length Bar visualization component
 */
const HomologyLengthBar = ({ value }) => {
    const numValue = parseHomologyLength(value);

    if (numValue === null) {
        return <div className="text-xs text-secondary/50 italic">—</div>;
    }

    // Scale: 0-3500 bp typical range
    const maxScale = 3500;
    const width = Math.min((numValue / maxScale) * 100, 100);

    return (
        <div className="flex flex-col gap-0.5 w-[60px]">
            <div className="flex items-center">
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-violet-400 to-violet-600 rounded-full transition-all duration-300"
                        style={{ width: `${width}%` }}
                    />
                </div>
            </div>
            <span className="text-[8px] font-mono text-secondary truncate">
                {value}
            </span>
        </div>
    );
};

/**
 * HR Rate Bar visualization component
 */
const HRRateBar = ({ wtRate, kuDeltaRate }) => {
    const wt = typeof wtRate === 'number' ? wtRate : null;
    const delta = typeof kuDeltaRate === 'number' ? kuDeltaRate : null;

    // Handle special cases
    if (kuDeltaRate === 'lethal') {
        return (
            <div className="flex items-center gap-2 text-rose-500">
                <AlertTriangle size={14} />
                <span className="text-xs font-medium">Lethal</span>
            </div>
        );
    }

    if (kuDeltaRate === 'no_change' || wtRate === 'no_change') {
        return (
            <div className="text-xs text-secondary italic">No change reported</div>
        );
    }

    if (kuDeltaRate === 'increase') {
        return (
            <div className="text-xs text-amber-600 italic">Increase reported</div>
        );
    }

    if (wt === null && delta === null) {
        return <div className="text-xs text-secondary/50 italic">Not reported</div>;
    }

    const maxVal = 100;
    const wtWidth = wt !== null ? Math.min((wt / maxVal) * 100, 100) : 0;
    const deltaWidth = delta !== null ? Math.min((delta / maxVal) * 100, 100) : 0;

    return (
        <div className="flex flex-col gap-1.5 min-w-[200px]">
            {/* WT Rate Bar */}
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-secondary w-7 text-right shrink-0">WT</span>
                <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden relative">
                    <div
                        className="h-full bg-gray-400 rounded-full transition-all duration-300"
                        style={{ width: `${wtWidth}%` }}
                    />
                </div>
                <span className="text-[10px] font-mono text-secondary w-12 shrink-0">
                    {wt !== null ? `~${wt.toFixed(0)}%` : '—'}
                </span>
            </div>
            {/* ΔKu Rate Bar */}
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-accent w-7 text-right shrink-0">ΔKu</span>
                <div className="flex-1 h-3 bg-teal-50 rounded-full overflow-hidden relative">
                    <div
                        className="h-full bg-accent rounded-full transition-all duration-300"
                        style={{ width: `${deltaWidth}%` }}
                    />
                </div>
                <span className="text-[10px] font-mono text-accent font-semibold w-12 shrink-0">
                    {delta !== null ? `~${delta.toFixed(0)}%` : '—'}
                </span>
            </div>
        </div>
    );
};

/**
 * Experimental Details component (always open)
 */
const ExperimentalDetails = ({ entry }) => {
    const hasDetails = entry.notes || entry.phenotypes || entry.specialized_methods;

    if (!hasDetails) {
        return <div className="text-xs text-secondary/50 italic">—</div>;
    }

    return (
        <div className="min-w-[180px] space-y-1 text-xs">
            {entry.notes && (
                <div>
                    <span className="font-semibold text-secondary">Notes: </span>
                    <span className="text-primary">{entry.notes}</span>
                </div>
            )}
            {entry.phenotypes && (
                <div>
                    <span className="font-semibold text-secondary">Phenotypes: </span>
                    <span className="text-primary">{entry.phenotypes}</span>
                </div>
            )}
            {entry.specialized_methods && (
                <div>
                    <span className="font-semibold text-secondary">Methods: </span>
                    <span className="text-primary">{entry.specialized_methods}</span>
                </div>
            )}
        </div>
    );
};

/**
 * Column filter dropdown
 */
const ColumnFilter = ({ column, options, value, onChange, onClear }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`p-1 rounded transition-colors ${value ? 'bg-accent/10 text-accent' : 'text-secondary hover:bg-surface'
                    }`}
                title={`Filter by ${column}`}
            >
                <Filter size={12} />
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
                    <div className="absolute top-full left-0 mt-1 z-20 bg-white border border-subtle rounded-lg shadow-lg min-w-[160px] max-h-[240px] overflow-y-auto">
                        <div className="p-2 border-b border-subtle flex items-center justify-between">
                            <span className="text-xs font-medium text-secondary">Filter</span>
                            {value && (
                                <button
                                    onClick={() => { onClear(); setIsOpen(false); }}
                                    className="text-xs text-accent hover:underline"
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                        <div className="py-1">
                            {options.map((opt, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => { onChange(opt); setIsOpen(false); }}
                                    className={`w-full text-left px-3 py-1.5 text-sm hover:bg-surface transition-colors ${value === opt ? 'bg-accent/10 text-accent font-medium' : 'text-primary'
                                        }`}
                                >
                                    {opt || '(empty)'}
                                </button>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

const KnockoutsDatabase = ({ onNavigateHome }) => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState({});
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/api/literature`);
                // Process data to add parsed rates
                const processed = response.data.map(entry => ({
                    ...entry,
                    wt_parsed: parseRate(entry.wt_rate),
                    ku_delta_parsed: parseRate(entry.ku_delta_rate),
                }));
                setData(processed);
            } catch (error) {
                console.error('Failed to fetch literature data', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Get unique values for each filterable column
    const filterOptions = useMemo(() => {
        const wtCategories = [...new Set(data.map(d => {
            const v = d.wt_parsed;
            if (v === null) return 'Not reported';
            if (v === 'lethal') return 'Lethal';
            if (v === 'no_change') return 'No change';
            if (v === 'increase') return 'Increase';
            if (v < 5) return '<5%';
            if (v < 15) return '5-15%';
            if (v < 30) return '15-30%';
            return '>30%';
        }))];
        const kuCategories = [...new Set(data.map(d => {
            const v = d.ku_delta_parsed;
            if (v === null) return 'Not reported';
            if (v === 'lethal') return 'Lethal';
            if (v === 'no_change') return 'No change';
            if (v === 'increase') return 'Increase';
            if (v < 50) return '<50%';
            if (v < 80) return '50-80%';
            if (v < 95) return '80-95%';
            return '>95%';
        }))];
        // Unique genes values
        const genesOptions = [...new Set(data.map(d => d.genes).filter(g => g && g.trim()))].sort();
        return { wtCategories, kuCategories, genesOptions };
    }, [data]);

    // Apply search and filters
    const filteredData = useMemo(() => {
        let result = data;

        // Search filter - includes experimental details
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            result = result.filter(d =>
                d.species?.toLowerCase().includes(q) ||
                d.title?.toLowerCase().includes(q) ||
                d.genes?.toLowerCase().includes(q) ||
                d.notes?.toLowerCase().includes(q) ||
                d.phenotypes?.toLowerCase().includes(q) ||
                d.specialized_methods?.toLowerCase().includes(q)
            );
        }

        // Column filters
        if (filters.wt) {
            result = result.filter(d => {
                const v = d.wt_parsed;
                if (filters.wt === 'Not reported') return v === null;
                if (filters.wt === 'Lethal') return v === 'lethal';
                if (filters.wt === 'No change') return v === 'no_change';
                if (filters.wt === 'Increase') return v === 'increase';
                if (filters.wt === '<5%') return typeof v === 'number' && v < 5;
                if (filters.wt === '5-15%') return typeof v === 'number' && v >= 5 && v < 15;
                if (filters.wt === '15-30%') return typeof v === 'number' && v >= 15 && v < 30;
                if (filters.wt === '>30%') return typeof v === 'number' && v >= 30;
                return true;
            });
        }
        if (filters.kuDelta) {
            result = result.filter(d => {
                const v = d.ku_delta_parsed;
                if (filters.kuDelta === 'Not reported') return v === null;
                if (filters.kuDelta === 'Lethal') return v === 'lethal';
                if (filters.kuDelta === 'No change') return v === 'no_change';
                if (filters.kuDelta === 'Increase') return v === 'increase';
                if (filters.kuDelta === '<50%') return typeof v === 'number' && v < 50;
                if (filters.kuDelta === '50-80%') return typeof v === 'number' && v >= 50 && v < 80;
                if (filters.kuDelta === '80-95%') return typeof v === 'number' && v >= 80 && v < 95;
                if (filters.kuDelta === '>95%') return typeof v === 'number' && v >= 95;
                return true;
            });
        }
        if (filters.genes) {
            result = result.filter(d => d.genes === filters.genes);
        }

        return result;
    }, [data, searchQuery, filters]);

    // Pagination
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    const paginatedData = useMemo(() => {
        const startIdx = (currentPage - 1) * itemsPerPage;
        return filteredData.slice(startIdx, startIdx + itemsPerPage);
    }, [filteredData, currentPage]);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, filters]);

    const clearAllFilters = () => {
        setSearchQuery('');
        setFilters({});
    };

    const hasActiveFilters = searchQuery || Object.keys(filters).length > 0;

    if (loading) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-2 border-subtle border-t-accent rounded-full animate-spin" />
                    <span className="text-xs font-mono text-secondary uppercase tracking-widest">Loading Database...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 w-full max-w-[1600px] mx-auto px-6 py-10">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-gradient-to-br from-amber-100 to-orange-100 rounded-xl">
                        <FlaskConical size={24} className="text-amber-600" />
                    </div>
                    <div>
                        <h1 className="text-3xl md:text-4xl font-serif font-light text-primary tracking-tight">
                            Ku70/Ku80 <span className="italic text-accent">Knockouts</span> Database
                        </h1>
                        <p className="text-sm text-secondary font-light mt-1">
                            Literature-curated HR rates from Ku knockout studies across fungal species
                        </p>
                    </div>
                </div>
            </div>

            {/* Search and Filter Bar */}
            <div className="mb-6 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                {/* Search Input */}
                <div className="relative flex-1 max-w-md">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
                    <input
                        type="text"
                        placeholder="Search by species name or phenotype..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-surface border border-subtle rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary hover:text-primary"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                {/* Stats & Clear Filters */}
                <div className="flex items-center gap-4">
                    <span className="text-sm text-secondary">
                        Showing <span className="font-semibold text-primary">{filteredData.length}</span> of {data.length} studies
                    </span>
                    {hasActiveFilters && (
                        <button
                            onClick={clearAllFilters}
                            className="text-xs text-accent hover:underline flex items-center gap-1"
                        >
                            <X size={12} /> Clear filters
                        </button>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className="bg-white border border-subtle rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gradient-to-r from-surface to-white border-b border-subtle">
                                <th className="text-left px-4 py-4 text-xs font-semibold text-secondary uppercase tracking-wider">
                                    Species
                                </th>
                                <th className="text-left px-4 py-4 text-xs font-semibold text-secondary uppercase tracking-wider">
                                    Paper
                                </th>
                                <th className="text-left px-4 py-4 text-xs font-semibold text-secondary uppercase tracking-wider">
                                    <div className="flex items-center gap-2">
                                        WT HR%
                                        <ColumnFilter
                                            column="WT Rate"
                                            options={filterOptions.wtCategories}
                                            value={filters.wt}
                                            onChange={(v) => setFilters(f => ({ ...f, wt: v }))}
                                            onClear={() => setFilters(f => { const { wt, ...rest } = f; return rest; })}
                                        />
                                    </div>
                                </th>
                                <th className="text-left px-4 py-4 text-xs font-semibold text-secondary uppercase tracking-wider">
                                    <div className="flex items-center gap-2">
                                        ΔKu HR%
                                        <ColumnFilter
                                            column="ΔKu Rate"
                                            options={filterOptions.kuCategories}
                                            value={filters.kuDelta}
                                            onChange={(v) => setFilters(f => ({ ...f, kuDelta: v }))}
                                            onClear={() => setFilters(f => { const { kuDelta, ...rest } = f; return rest; })}
                                        />
                                    </div>
                                </th>
                                <th className="text-left px-4 py-4 text-xs font-semibold text-secondary uppercase tracking-wider min-w-[220px]">
                                    HR Rate Comparison
                                </th>
                                <th className="text-left px-4 py-4 text-xs font-semibold text-secondary uppercase tracking-wider">
                                    <div className="flex items-center gap-2">
                                        Gene(s) Knocked Out
                                        <ColumnFilter
                                            column="Genes"
                                            options={filterOptions.genesOptions}
                                            value={filters.genes}
                                            onChange={(v) => setFilters(f => ({ ...f, genes: v }))}
                                            onClear={() => setFilters(f => { const { genes, ...rest } = f; return rest; })}
                                        />
                                    </div>
                                </th>
                                <th className="text-left px-4 py-4 text-xs font-semibold text-secondary uppercase tracking-wider">
                                    <div className="flex items-center gap-1">
                                        <Ruler size={12} />
                                        Homology
                                    </div>
                                </th>
                                <th className="text-left px-4 py-4 text-xs font-semibold text-secondary uppercase tracking-wider min-w-[150px]">
                                    <div className="flex items-center gap-1">
                                        <Info size={12} />
                                        Details
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-subtle">
                            {paginatedData.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center text-secondary">
                                        <div className="flex flex-col items-center gap-2">
                                            <Search size={24} className="text-subtle" />
                                            <span>No studies found matching your criteria</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                paginatedData.map((entry, idx) => (
                                    <tr
                                        key={idx}
                                        className="group hover:bg-surface/50 transition-colors"
                                    >
                                        {/* Species */}
                                        <td className="px-4 py-4">
                                            <span className="font-serif text-primary text-base italic group-hover:text-accent transition-colors">
                                                {entry.species}
                                            </span>
                                        </td>

                                        {/* Paper - Full title, wider column */}
                                        <td className="px-4 py-4 min-w-[400px]">
                                            <a
                                                href={entry.paper_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-start gap-2 text-sm text-primary hover:text-accent transition-colors group/link"
                                            >
                                                <span>{entry.title}</span>
                                                <ExternalLink size={12} className="text-secondary group-hover/link:text-accent shrink-0 mt-0.5" />
                                            </a>
                                        </td>

                                        {/* WT Rate with ~ prefix */}
                                        <td className="px-4 py-4">
                                            <span className={`font-mono text-sm ${entry.wt_parsed === 'lethal' ? 'text-rose-500' :
                                                entry.wt_parsed === 'no_change' ? 'text-secondary italic' :
                                                    entry.wt_parsed === 'increase' ? 'text-amber-600 italic' :
                                                        entry.wt_parsed === null ? 'text-secondary/50' : 'text-secondary'
                                                }`}>
                                                {formatRate(entry.wt_parsed)}
                                            </span>
                                        </td>

                                        {/* ΔKu Rate with ~ prefix */}
                                        <td className="px-4 py-4">
                                            <span className={`font-mono text-sm font-semibold ${entry.ku_delta_parsed === 'lethal' ? 'text-rose-500' :
                                                entry.ku_delta_parsed === 'no_change' ? 'text-secondary italic font-normal' :
                                                    entry.ku_delta_parsed === 'increase' ? 'text-amber-600 italic font-normal' :
                                                        entry.ku_delta_parsed === null ? 'text-secondary/50 font-normal' : 'text-accent'
                                                }`}>
                                                {formatRate(entry.ku_delta_parsed)}
                                            </span>
                                        </td>

                                        {/* HR Rate Bar */}
                                        <td className="px-4 py-4">
                                            <HRRateBar
                                                wtRate={entry.wt_parsed}
                                                kuDeltaRate={entry.ku_delta_parsed}
                                            />
                                        </td>

                                        {/* Gene(s) Knocked Out */}
                                        <td className="px-4 py-4">
                                            <span className="text-sm text-primary font-medium">
                                                {entry.genes ? entry.genes.replace(/\?/g, 'Δ') : '—'}
                                            </span>
                                        </td>

                                        {/* Homology Length */}
                                        <td className="px-4 py-4">
                                            <HomologyLengthBar value={entry.homology_length} />
                                        </td>

                                        {/* Experimental Details */}
                                        <td className="px-4 py-4">
                                            <ExperimentalDetails entry={entry} />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="border-t border-subtle px-6 py-4 flex items-center justify-between bg-surface/30">
                        <span className="text-sm text-secondary">
                            Page {currentPage} of {totalPages}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-2 rounded-lg border border-subtle bg-white hover:bg-surface disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft size={16} />
                            </button>

                            {/* Page numbers */}
                            <div className="flex items-center gap-1">
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                    let pageNum;
                                    if (totalPages <= 5) {
                                        pageNum = i + 1;
                                    } else if (currentPage <= 3) {
                                        pageNum = i + 1;
                                    } else if (currentPage >= totalPages - 2) {
                                        pageNum = totalPages - 4 + i;
                                    } else {
                                        pageNum = currentPage - 2 + i;
                                    }
                                    return (
                                        <button
                                            key={pageNum}
                                            onClick={() => setCurrentPage(pageNum)}
                                            className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${currentPage === pageNum
                                                ? 'bg-accent text-white'
                                                : 'hover:bg-surface text-secondary'
                                                }`}
                                        >
                                            {pageNum}
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2 rounded-lg border border-subtle bg-white hover:bg-surface disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default KnockoutsDatabase;
