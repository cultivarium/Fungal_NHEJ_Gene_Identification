import { ExternalLink, Database, X, BookOpen } from 'lucide-react';
import axios from 'axios';
import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api/config';
import { LiteratureEntry } from './LiteratureCard';

const FilterBadge = ({ label, count, color, active, onClick }) => {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all duration-200 group ${active
                ? `bg-${color}-50 border-${color}-500 shadow-sm`
                : 'bg-white border-subtle hover:border-accent/50 hover:bg-surface'
                }`}
        >
            <div className="flex items-center gap-3">
                <div className={`
                    w-8 h-8 rounded-full flex items-center justify-center text-white font-bold shadow-sm transition-transform group-hover:scale-105
                    ${label === 'Ku70' ? 'bg-emerald-500' : label === 'Ku80' ? 'bg-indigo-500' : label === 'Lig4' ? 'bg-amber-500' : 'bg-gray-400'}
                `}>
                    {label === 'Candidates' ? '?' : label === 'Lig4' ? 'L4' : label.replace('Ku', '')}
                </div>
                <div className="text-left">
                    <div className={`text-xs font-bold uppercase tracking-wider ${active ? 'text-primary' : 'text-secondary'}`}>
                        {label}
                    </div>
                    {active && <div className="text-[10px] text-accent font-medium">Active</div>}
                </div>
            </div>
            <span className="text-lg font-mono font-semibold text-secondary group-hover:text-primary">
                {count}
            </span>
        </button>
    );
};

const SimilarGenomesPanel = ({ architecture, selectedGeneHits, genomeData, onSelectGenome, onClose, onFilterChange }) => {
    const [genomes, setGenomes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeFilters, setActiveFilters] = useState([]);
    const [showAllHits, setShowAllHits] = useState(false); // Toggle for full hits list (Closest Homolog section)

    // Calculate counts from genomeData for the badges
    const counts = {
        Ku70: 0,
        Ku80: 0,
        Lig4: 0,
        Candidates: 0
    };

    if (genomeData && genomeData.hits) {
        counts.Ku70 = genomeData.hits.filter(h => h.classification?.type === 'Ku70').length;
        counts.Ku80 = genomeData.hits.filter(h => h.classification?.type === 'Ku80').length;
        counts.Lig4 = genomeData.hits.filter(h => h.classification?.type === 'Lig4').length;
        counts.Candidates = genomeData.hits.filter(h => h.classification?.type === 'candidate').length;
    }

    const toggleFilter = (filter) => {
        let newFilters;
        if (activeFilters.includes(filter)) {
            newFilters = activeFilters.filter(f => f !== filter);
        } else {
            newFilters = [...activeFilters, filter];
        }
        setActiveFilters(newFilters);
        // Propagate up to App -> GenomeView
        if (onFilterChange) onFilterChange(newFilters);
    };

    // Parse "Closest Homolog" from hits for the default view
    const nearestKnown = [];
    if (genomeData && genomeData.hits) {
        genomeData.hits.forEach(hit => {
            if (hit.best_hit) {
                // simple dedup
                const exists = nearestKnown.find(nk => nk.species === hit.best_hit.species && nk.type === hit.classification?.type);
                if (!exists) {
                    nearestKnown.push({
                        species: hit.best_hit.species,
                        identity: hit.best_hit.identity,
                        type: hit.classification?.type
                    });
                }
            }
        });
    }

    useEffect(() => {
        const fetchGenomes = async () => {
            if (!architecture) {
                setGenomes([]);
                return;
            }
            setLoading(true);
            try {
                const response = await axios.get(`${API_BASE_URL}/api/architecture?name=${encodeURIComponent(architecture)}`);
                setGenomes(response.data);
            } catch (error) {
                console.error("Failed to fetch architecture genomes", error);
            } finally {
                setLoading(false);
            }
        };

        fetchGenomes();
    }, [architecture]);

    return (
        <div className="h-full flex flex-col gap-8 pb-20 relative px-4">

            {/* MODE 1: Selected Gene Hits View (Exclusive Overlay) */}
            {selectedGeneHits ? (
                <div className="flex-1 flex flex-col -mx-4 px-4 h-full bg-white/50 relative">
                    <div className="flex items-start justify-between mb-2 pt-4">
                        <div>
                            <h3 className="text-sm font-bold text-secondary mb-1 font-sans">
                                BLAST hits for gene <span className="font-mono text-primary">#{selectedGeneHits.geneId}</span>
                            </h3>
                        </div>
                        <button
                            onClick={onClose}
                            className="text-secondary hover:text-primary p-1 hover:bg-subtle rounded transition-colors"
                            title="Close panel"
                        >
                            <X size={14} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 pb-20">
                        <div className="space-y-0">
                            {selectedGeneHits.hits.map((hit, idx) => (
                                <div key={idx} className="py-2 border-b border-subtle/40 last:border-0 hover:bg-surface/50 -mx-2 px-2 transition-colors">
                                    <div className="flex justify-between items-baseline mb-0.5">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <span className="font-bold text-primary text-xs truncate max-w-[140px]" title={hit.species}>{hit.species}</span>
                                            <span className={`text-[8px] px-1 py-0 rounded-sm uppercase tracking-wide font-bold ${hit.type === 'Ku70' ? 'bg-emerald-100 text-emerald-800' : hit.type === 'Ku80' ? 'bg-indigo-100 text-indigo-800' : hit.type === 'Lig4' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100'}`}>
                                                {hit.type}
                                            </span>
                                        </div>
                                        <span className="text-[10px] font-mono font-bold text-accent shrink-0">{hit.identity.toFixed(1)}%</span>
                                    </div>
                                    <div className="flex justify-between items-center text-[9px] text-secondary/70 font-mono">
                                        <span className="truncate pr-4" title={`${hit.subject_id} • ${hit.title}`}>
                                            {hit.subject_id} • <span className="italic opacity-80">{hit.title}</span>
                                        </span>
                                        <span className="shrink-0">{hit.e_value.toExponential(0)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            ) : (
                /* MODE 2: Standard View (Literature + Filters + [Closest Homolog OR Architecture]) */
                <>
                    {/* Literature Section */}
                    {genomeData && genomeData.literature && genomeData.literature.length > 0 && !architecture && (
                        <div className="pt-4">
                            <h3 className="text-sm font-bold text-secondary mb-3 flex items-center gap-2 font-sans">
                                <BookOpen size={16} className="text-secondary/60" />
                                Relevant Literature
                            </h3>
                            <div className="flex flex-col gap-4">
                                {genomeData.literature.map((entry, idx) => (
                                    <LiteratureEntry key={idx} entry={entry} compact={true} />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Filter Badges Section */}
                    <div className={`space-y-3 ${architecture ? 'hidden' : ''}`}>
                        <h3 className="text-sm font-bold text-secondary mb-4 font-sans">
                            Gene Counts & Filters
                        </h3>
                        <FilterBadge
                            label="Ku70"
                            count={counts.Ku70}
                            color="emerald"
                            active={activeFilters.includes('Ku70')}
                            onClick={() => toggleFilter('Ku70')}
                        />
                        <FilterBadge
                            label="Ku80"
                            count={counts.Ku80}
                            color="indigo"
                            active={activeFilters.includes('Ku80')}
                            onClick={() => toggleFilter('Ku80')}
                        />
                        <FilterBadge
                            label="Lig4"
                            count={counts.Lig4}
                            color="amber"
                            active={activeFilters.includes('Lig4')}
                            onClick={() => toggleFilter('Lig4')}
                        />
                        {counts.Candidates > 0 && (
                            <FilterBadge
                                label="Candidates"
                                count={counts.Candidates}
                                color="gray"
                                active={activeFilters.includes('Candidates')}
                                onClick={() => toggleFilter('Candidates')}
                            />
                        )}
                        {activeFilters.length > 0 && (
                            <button
                                onClick={() => { setActiveFilters([]); if (onFilterChange) onFilterChange([]); }}
                                className="text-xs text-accent hover:underline w-full text-center mt-2 font-mono"
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>

                    {/* Bottom Section: Closest Homolog OR Architecture */}
                    {architecture ? (
                        /* Similar Architectures View */
                        <div className="flex-1 flex flex-col border-t border-subtle pt-6 -mx-4 px-4 bg-white/50">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h3 className="text-sm font-bold text-secondary mb-1 flex items-center gap-2 font-sans">
                                        <Database size={16} className="text-accent" />
                                        Similar Architectures
                                    </h3>
                                    <p className="text-xs text-secondary/60 font-mono bg-white inline-block px-1.5 py-0.5 rounded border border-subtle truncate max-w-[200px]" title={architecture}>
                                        {architecture}
                                    </p>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="text-secondary hover:text-primary p-1 hover:bg-subtle rounded transition-colors"
                                    title="Close panel"
                                >
                                    <X size={14} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                                {loading ? (
                                    <div className="flex justify-center py-10">
                                        <div className="w-5 h-5 border-2 border-subtle border-t-accent rounded-full animate-spin"></div>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <div className="text-[9px] uppercase tracking-widest text-secondary mb-2">
                                            {genomes.length} genomes found
                                        </div>
                                        {genomes.map((g) => (
                                            <div
                                                key={g.accession}
                                                onClick={() => onSelectGenome(g.accession)}
                                                className="p-2.5 rounded bg-white border border-subtle hover:border-accent hover:shadow-sm cursor-pointer group transition-all"
                                            >
                                                <div className="font-serif text-sm text-primary group-hover:text-accent font-medium flex items-center justify-between">
                                                    {g.species}
                                                </div>
                                                <div className="text-[10px] font-mono text-secondary mt-1 opacity-70 flex items-center gap-1">
                                                    {g.accession}
                                                    <ExternalLink size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        /* Closest Homolog View (Default) */
                        nearestKnown.length > 0 && (
                            <div>
                                <h3 className="text-sm font-bold text-secondary mb-3 border-t border-subtle pt-6 font-sans">
                                    Closest homolog
                                </h3>
                                <div className="space-y-4">
                                    {nearestKnown.slice(0, 2).map((nk, idx) => ( // Show top 2 distinct types usually
                                        <div key={idx} className="bg-white p-4 rounded-lg border border-subtle shadow-sm flex items-start justify-between">
                                            <div>
                                                <div className="text-base font-bold bg-subtle/20 px-2 py-1 rounded text-primary inline-block mb-1">{nk.species}</div>
                                                <div className="text-xs text-secondary font-mono mt-1 uppercase tracking-wide opacity-70 pl-1">
                                                    {nk.type} • <span className="text-primary font-bold">{nk.identity.toFixed(1)}% ID</span>
                                                </div>
                                            </div>
                                            <div className={`w-2 h-2 rounded-full mt-2 ${nk.type === 'Ku70' ? 'bg-emerald-500' : nk.type === 'Ku80' ? 'bg-indigo-500' : nk.type === 'Lig4' ? 'bg-amber-500' : 'bg-gray-400'}`} />
                                        </div>
                                    ))}
                                </div>

                            </div>
                        )
                    )}
                </>
            )}
        </div>
    );
};

export default SimilarGenomesPanel;
