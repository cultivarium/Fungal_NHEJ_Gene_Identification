import { BookOpen, ExternalLink, TrendingUp, Microscope } from 'lucide-react';

/**
 * Extract a readable source name from a URL
 */
const getSourceFromUrl = (url) => {
    try {
        const hostname = new URL(url).hostname.replace('www.', '');
        const sourceMap = {
            'pubmed.ncbi.nlm.nih.gov': 'PubMed',
            'pmc.ncbi.nlm.nih.gov': 'PubMed Central',
            'sciencedirect.com': 'ScienceDirect',
            'nature.com': 'Nature',
            'springer.com': 'Springer',
            'link.springer.com': 'Springer',
            'wiley.com': 'Wiley',
            'onlinelibrary.wiley.com': 'Wiley',
            'academic.oup.com': 'Oxford Academic',
            'journals.asm.org': 'ASM Journals',
            'journals.plos.org': 'PLOS',
            'tandfonline.com': 'Taylor & Francis',
            'pdfs.semanticscholar.org': 'Semantic Scholar',
            'dbpia.co.kr': 'DBpia',
            'doi.org': 'DOI Link',
        };
        return sourceMap[hostname] || hostname.split('.')[0].charAt(0).toUpperCase() + hostname.split('.')[0].slice(1);
    } catch {
        return 'Publication';
    }
};

/**
 * Format HR rate for display, handling various input formats
 */
const formatRate = (rate) => {
    if (!rate || rate === 'nan' || rate === 'NaN') return null;
    const cleaned = rate.replace('%', '').trim();
    if (cleaned === 'no change' || cleaned === 'lethal') return cleaned;
    const num = parseFloat(cleaned);
    if (isNaN(num)) return rate;
    return `~${num.toFixed(1)}%`;
};

export const LiteratureEntry = ({ entry }) => {
    const source = getSourceFromUrl(entry.paper_url);
    const wtRate = formatRate(entry.wt_rate);
    const kuDeltaRate = formatRate(entry.ku_delta_rate);
    const hasRates = wtRate && kuDeltaRate && wtRate !== 'no change' && kuDeltaRate !== 'no change';

    return (
        <div className="group relative bg-gradient-to-br from-amber-50/80 to-orange-50/60 border border-amber-200/60 rounded-xl p-5 hover:shadow-lg transition-all duration-300 hover:border-amber-300/80">
            {/* Decorative accent */}
            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-amber-400 to-orange-400 rounded-l-xl" />

            <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                    {/* Header */}
                    <div className="flex items-center gap-2 mb-3">
                        <div className="p-1.5 bg-amber-100 rounded-lg">
                            <BookOpen size={14} className="text-amber-600" />
                        </div>
                        <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
                            Published Ku Knockout Study
                        </span>
                    </div>

                    {/* Source & Link */}
                    {/* Source & Link */}
                    <a
                        href={entry.paper_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-start gap-2 text-primary font-serif text-lg font-medium hover:text-amber-700 transition-colors group/link mb-2"
                    >
                        <span>{entry.title || source}</span>
                        <ExternalLink size={14} className="text-secondary group-hover/link:text-amber-600 transition-colors mt-1 shrink-0" />
                    </a>

                    <div className="text-xs font-mono text-secondary uppercase tracking-widest mb-4">
                        {source}
                    </div>

                    {/* HR Rate Comparison */}
                    {hasRates && (
                        <div className="mt-4 flex items-center gap-6">
                            <div className="flex items-center gap-2">
                                <Microscope size={14} className="text-secondary" />
                                <span className="text-xs text-secondary uppercase tracking-wide">HR Rate:</span>
                            </div>
                            {/* HR Rate Comparison */}
                            <div className="flex gap-4">
                                <div className="flex flex-col">
                                    <span className="text-[10px] uppercase tracking-wider text-secondary/70 font-mono mb-1">Wild Type</span>
                                    <div className="text-md font-mono text-secondary font-semibold">
                                        {wtRate ? (
                                            wtRate
                                        ) : (
                                            <span className="text-subtle italic">--</span>
                                        )}
                                    </div>
                                </div>
                                <div className="w-px bg-subtle/50 my-1" />
                                <div className="flex flex-col">
                                    <span className="text-[10px] uppercase tracking-wider text-accent/80 font-mono mb-1">ΔKu70/80</span>
                                    <div className="text-md font-mono text-accent font-bold">
                                        {kuDeltaRate ? (
                                            kuDeltaRate
                                        ) : (
                                            <span className="text-subtle italic">Not reported</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Special cases */}
                    {wtRate === 'no change' && (
                        <div className="mt-3 text-sm text-secondary italic">
                            No significant change in HR rate reported
                        </div>
                    )}
                    {wtRate === 'lethal' && (
                        <div className="mt-3 text-sm text-rose-600 font-medium">
                            Ku knockout is lethal in this species
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const LiteratureCard = ({ literature }) => {
    if (!literature || literature.length === 0) return null;

    return (
        <div className="w-full mb-10">
            <div className="flex items-center gap-2 mb-4">
                <BookOpen size={18} className="text-amber-600" />
                <h3 className="text-lg font-serif font-semibold text-primary">
                    Literature References
                </h3>
                <span className="text-xs text-secondary bg-surface px-2 py-0.5 rounded-full">
                    {literature.length} {literature.length === 1 ? 'paper' : 'papers'}
                </span>
            </div>

            <div className="grid gap-4">
                {literature.map((entry, idx) => (
                    <LiteratureEntry key={idx} entry={entry} />
                ))}
            </div>
        </div>
    );
};

export default LiteratureCard;
