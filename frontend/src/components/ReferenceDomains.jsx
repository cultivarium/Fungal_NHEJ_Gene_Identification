
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api/config';
import DomainBlock from './DomainBlock';

const FEATURED_ACCESSIONS = [
    'GCF_000149205.2', // Aspergillus nidulans
    'GCA_000002855.2', // Aspergillus niger
    'GCA_000167675.2', // Trichoderma reesei QM6a
    'GCF_000328475.2', // Mycosarcoma maydis
];

const ReferenceDomains = ({ onSelect }) => {
    // Start with Neurospora (fetched separately) + others
    const [neurospora, setNeurospora] = useState(null);
    const [featured, setFeatured] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAll = async () => {
            try {
                // 1. Fetch Neurospora (Reference)
                const refRes = await axios.get(`${API_BASE_URL}/api/reference/neurospora`);
                setNeurospora(refRes.data);

                // 2. Fetch others
                const promises = FEATURED_ACCESSIONS.map(acc =>
                    axios.get(`${API_BASE_URL}/api/genome/${acc}`).then(r => r.data)
                );

                const results = await Promise.all(promises);

                // Process results to look like the reference structure (picking best Ku70/Ku80)
                const processed = results.map(genome => {
                    if (genome.error) return null;

                    // Simple heuristic to pick best "complete" or "partial"
                    // Helper to find best
                    const findBest = (type) => {
                        const hits = genome.hits.filter(h => h.classification.type === type);
                        // Sort by priority (1=complete, 2=partial)
                        hits.sort((a, b) => a.classification.priority - b.classification.priority);
                        return hits[0] || null;
                    };

                    return {
                        species: genome.species,
                        genome_accession: genome.accession,
                        Ku70: findBest('Ku70'),
                        Ku80: findBest('Ku80'),
                    };
                }).filter(Boolean);

                setFeatured(processed);

            } catch (err) {
                console.error("Failed to load featured genomes", err);
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    if (loading) return <div className="h-64 flex items-center justify-center text-xs text-secondary uppercase tracking-widest bg-white rounded-xl border border-subtle">Loading Featured Genomes...</div>;

    const renderGene = (gene, title) => {
        if (!gene) return <div className="text-[10px] text-secondary/40 italic mb-2">{title} not found</div>;

        return (
            <div className="mb-2 last:mb-0">
                <div className="flex items-center justify-between mb-1">
                    <h4 className="font-serif text-primary italic text-sm">{title}</h4>
                    <span className="text-[10px] font-mono text-secondary uppercase tracking-widest">{gene.length} aa</span>
                </div>
                {/* Scaled Architecture Diagram */}
                <div className="relative h-4 w-full bg-subtle/20 rounded border border-subtle/40 shadow-inner">
                    {/* Scale marks */}
                    <div className="absolute inset-0 flex justify-between px-2 opacity-5 pointer-events-none">
                        {[...Array(10)].map((_, i) => <div key={i} className="h-full w-px bg-primary" />)}
                    </div>

                    {gene.domains.map((domain, idx) => (
                        <DomainBlock key={idx} domain={domain} proteinLength={gene.length} mini={true} />
                    ))}
                </div>
            </div>
        );
    };

    const renderCard = (data) => (
        <div key={data.genome_accession} className="mb-8 last:mb-0">
            <button
                onClick={() => onSelect && onSelect(data.genome_accession)}
                className="font-serif text-md text-primary font-medium hover:text-accent transition-colors w-full text-left mb-2 flex items-center justify-between"
            >
                {data.species}
                <span className="text-[10px] font-mono text-secondary/50">{data.genome_accession}</span>
            </button>

            <div className="pl-2 border-l-2 border-subtle/30">
                {renderGene(data.Ku70, "Ku70")}
                {renderGene(data.Ku80, "Ku80")}
            </div>
        </div>
    );

    return (
        <div className="bg-white rounded-sm border border-subtle shadow-sm p-6 w-full">
            <h3 className="text-sm font-mono uppercase tracking-widest text-secondary mb-6 pb-2 border-b border-subtle">Characterized homologs</h3>

            {neurospora && renderCard(neurospora)}
            {featured.map(renderCard)}

        </div>
    );
};

export default ReferenceDomains;
