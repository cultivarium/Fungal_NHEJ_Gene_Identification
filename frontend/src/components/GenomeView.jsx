import { useState } from 'react';
import { ExternalLink, Database, Download, Dna, ChevronDown, ChevronUp, ChevronRight, CheckCircle, AlertCircle, HelpCircle } from 'lucide-react';
import DomainBlock from './DomainBlock';


const BlastHits = ({ hits, bestHit, onShowHits }) => {
    if (!bestHit) return null;

    return (
        <div className="mt-4 pt-4 border-t border-subtle/30">
            {/* Best Hit Summary */}
            <div className="flex items-center gap-3 text-secondary">
                <span className="font-semibold text-xs uppercase tracking-wider text-secondary/80">
                    Closest characterized homolog:
                </span>
                <span className="font-bold text-primary text-sm">
                    {bestHit.species}
                </span>
                <span className="font-mono text-xs text-secondary/70">
                    ({bestHit.identity.toFixed(1)}% id)
                </span>

                {hits.length > 0 && (
                    <button
                        onClick={() => onShowHits(hits)}
                        className="ml-auto flex items-center gap-1.5 text-xs text-accent hover:underline uppercase tracking-wider font-medium"
                    >
                        Show all {hits.length} hits <ChevronRight size={12} />
                    </button>
                )}
            </div>
        </div>
    );
};

const ClassificationBadge = ({ classification }) => {
    const { type, status } = classification;

    const getBadgeStyles = () => {
        if (type === 'Ku70') {
            return status === 'complete'
                ? 'bg-emerald-500 text-white border-emerald-600'
                : 'bg-emerald-100 text-emerald-700 border-emerald-300';
        }
        if (type === 'Ku80') {
            return status === 'complete'
                ? 'bg-indigo-500 text-white border-indigo-600'
                : 'bg-indigo-100 text-indigo-700 border-indigo-300';
        }
        if (type === 'Lig4') {
            return status === 'complete'
                ? 'bg-amber-500 text-white border-amber-600'
                : 'bg-amber-100 text-amber-700 border-amber-300';
        }
        return 'bg-gray-100 text-gray-600 border-gray-300';
    };

    const getIcon = () => {
        if (status === 'complete') return <CheckCircle size={10} />;
        if (type === 'candidate') return <HelpCircle size={10} />;
        return <AlertCircle size={10} />;
    };

    const getLabel = () => {
        if (type === 'candidate') return 'Candidate';
        return type;
    };

    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border ${getBadgeStyles()}`}>
            {getIcon()}
            {getLabel()}
            {status === 'partial' && <span className="opacity-70">(partial)</span>}
        </span>
    );
};

const HitRow = ({ hit, isAdjacentToNext, onShowSimilar, onShowHits, isComplete }) => {
    const rowClasses = isComplete
        ? "relative pl-6 pr-8 py-6 border-l-2 border-accent bg-accent/5 hover:bg-accent/10 transition-colors group"
        : "relative pl-6 pr-8 py-6 border-l border-subtle hover:bg-surface/50 transition-colors group";

    return (
        <div className={rowClasses}>
            {/* Adjacency Indicator */}
            {isAdjacentToNext && (
                <div className="absolute left-[-1px] top-1/2 bottom-0 w-[2px] bg-accent" />
            )}

            <div className="flex flex-col md:flex-row md:items-start justify-between mb-5 gap-6">
                <div className="flex-1">
                    <ClassificationBadge classification={hit.classification} />
                    <div className="mb-1 flex items-baseline gap-3">
                        <span className="font-bold text-primary text-xl font-mono">{hit.id}</span>
                        <h3 className="text-lg font-serif text-secondary italic inline">
                            {hit.description.replace(/\[.*?\]$/, '').trim()}
                        </h3>
                    </div>

                    {/* NCBI Metadata & Links */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-secondary mt-2 font-mono">
                        {hit.ncbi_locus_tag && hit.ncbi_locus_tag !== 'N/A' && (
                            <a
                                href={`https://www.ncbi.nlm.nih.gov/gene/?term=${hit.ncbi_locus_tag}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 border border-subtle/60 rounded bg-surface/50 hover:bg-surface hover:text-accent hover:border-accent/30 transition-colors"
                                title="Search Gene on NCBI"
                            >
                                <span>Gene: {hit.ncbi_locus_tag}</span>
                                <ExternalLink size={12} className="stroke-[1.5]" />
                            </a>
                        )}
                        {hit.ncbi_contig && hit.ncbi_contig !== 'Unknown' && (
                            <a
                                href={(function () {
                                    let url = `https://www.ncbi.nlm.nih.gov/nuccore/${hit.ncbi_contig}?report=graph`;
                                    const loc = hit.ncbi_location;
                                    if (loc) {
                                        const nums = (loc.match(/\d+/g) || []).map(Number);
                                        if (nums.length >= 2) {
                                            const min = Math.min(...nums);
                                            const max = Math.max(...nums);
                                            url += `&from=${min}&to=${max}`;
                                        }
                                    }
                                    return url;
                                })()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 border border-subtle/60 rounded bg-surface/50 hover:bg-surface hover:text-accent hover:border-accent/30 transition-colors"
                                title="View Contig on NCBI"
                            >
                                <span>Contig: {hit.ncbi_contig}</span>
                                <ExternalLink size={12} className="stroke-[1.5]" />
                            </a>
                        )}
                        <a
                            href={`https://www.ncbi.nlm.nih.gov/protein/${hit.id}?report=fasta`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 border border-subtle/60 rounded bg-surface/50 hover:bg-surface hover:text-accent hover:border-accent/30 transition-colors"
                            title={`View Protein FASTA: ${hit.id}`}
                        >
                            <span>Protein: {hit.id}</span>
                            <ExternalLink size={12} className="stroke-[1.5]" />
                        </a>
                    </div>
                </div>

                <div className="text-right flex flex-col items-end shrink-0">
                    <span className="font-mono text-[10px] text-secondary/60 uppercase tracking-widest">
                        {hit.length} aa
                    </span>
                </div>
            </div>

            {/* Scaled Architecture Diagram */}
            <div className="relative h-12 w-full mt-4 mb-2">
                {/* Scale Bar Visual */}
                <div className="absolute top-0 left-0 right-0 h-px bg-secondary/20 flex justify-between text-[9px] font-mono text-secondary/50">
                    <span className="-mt-3">0</span>
                    <div className="h-2 w-px bg-secondary/20 mx-auto" /> {/* Midpoint tick if desired */}
                    <span className="-mt-3">{hit.length}</span>
                </div>

                {/* Domain Track */}
                <div className="absolute top-4 left-0 right-0 h-8 bg-subtle/20 rounded border border-subtle/40 shadow-inner">
                    {hit.domains.map((domain, idx) => (
                        <DomainBlock key={idx} domain={domain} proteinLength={hit.length} />
                    ))}
                </div>
            </div>

            {/* Architecture Metadata */}
            <div className="flex items-center gap-4 mt-4 mb-3">
                <div className="text-[10px] text-secondary font-mono uppercase tracking-wider break-all opacity-60">{hit.architecture}</div>
            </div>

            <div className="mt-6 pt-4 border-t border-subtle/30 flex items-center gap-4 mb-2">
                <span className="text-sm text-secondary font-medium">Genomes with Ku genes with a similar domain architecture:</span>
                <button
                    onClick={() => onShowSimilar(hit.architecture)}
                    className="flex items-center gap-1.5 text-sm text-accent font-medium hover:underline group/freq"
                >
                    <Database size={14} />
                    <span>View {hit.frequency} genomes</span>
                </button>
            </div>

            {/* Closest Characterized Homolog (Moved to Bottom) */}
            <BlastHits hits={hit.blast_hits || []} bestHit={hit.best_hit} onShowHits={(hits) => onShowHits(hits, hit.id)} />
        </div >
    );
};

const GenomeView = ({ data, onShowSimilar, onShowHits, activeFilters = [] }) => {
    if (!data) return null;

    // Separate hits by classification
    const completeHits = data.hits.filter(h => h.classification?.status === 'complete' && h.classification?.type !== 'candidate');
    const partialHits = data.hits.filter(h => h.classification?.status === 'partial' && h.classification?.type !== 'candidate');
    const candidateHits = data.hits.filter(h => h.classification?.type === 'candidate');

    // Filter Logic
    // If activeFilters is empty, show everything (default behavior)
    // If activeFilters has items, only show hits that match the selected types
    const isFiltered = activeFilters && activeFilters.length > 0;

    const shouldShow = (hit) => {
        if (!isFiltered) return true;

        const type = hit.classification?.type;
        // Map UI filter names to data types if needed, or assume direct match
        // Filters: 'Ku70', 'Ku80', 'Candidates', 'Lig4'
        if (type === 'Ku70' && activeFilters.includes('Ku70')) return true;
        if (type === 'Ku80' && activeFilters.includes('Ku80')) return true;
        if (type === 'Lig4' && activeFilters.includes('Lig4')) return true;
        if (type === 'candidate' && activeFilters.includes('Candidates')) return true;

        return false;
    };

    const mainHits = [...completeHits, ...partialHits].filter(shouldShow);
    const filteredCandidates = candidateHits.filter(shouldShow);

    // Unified list: hits, then candidates
    const allHits = [...mainHits, ...filteredCandidates];

    return (
        <div className="w-full max-w-full mx-auto">
            {/* Header removed (moved to App.jsx) */}

            {/* Top Summaries removed (moved to sidebar) */}

            {/* Main Hits List */}
            <div className="space-y-4 border-t border-subtle">
                {allHits.map((hit, idx) => {
                    const nextHit = allHits[idx + 1];
                    const isAdjacent = nextHit && Math.abs(nextHit.position - hit.position) === 1;

                    return (
                        <div
                            key={hit.id}
                        >
                            <HitRow
                                hit={hit}
                                isAdjacentToNext={isAdjacent}
                                onShowSimilar={onShowSimilar}
                                onShowHits={onShowHits}
                                isComplete={hit.classification?.status === 'complete'}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default GenomeView;
