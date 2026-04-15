
import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api/config';
import { ChevronRight, ChevronDown, Folder, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TaxonNode = ({ node, level = 0, onSelect }) => {
    // Auto-open kingdom (level 0) by default
    const [isOpen, setIsOpen] = useState(level < 1);
    const hasChildren = node.children && node.children.length > 0;
    const isSpecies = node.rank === 'species_binomial';

    const isGenome = node.rank === 'genome';

    const handleClick = () => {
        if (isGenome) {
            if (onSelect) {
                onSelect(node.name);
            }
        } else if (hasChildren) {
            setIsOpen(!isOpen);
        }
    };

    return (
        <div className="select-none">
            <div
                className={`flex items-center gap-2 py-1.5 px-2 rounded cursor-pointer transition-colors hover:bg-surface/60 ${isOpen ? 'bg-surface/30' : ''}`}
                style={{ paddingLeft: `${level * 16 + 8}px` }}
                onClick={handleClick}
            >
                {/* Icon */}
                <span className="text-secondary/60 shrink-0">
                    {hasChildren && !isGenome ? (
                        isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />
                    ) : (
                        isGenome ? (
                            <div className="w-[14px] h-[14px] rounded-full bg-accent/20 flex items-center justify-center">
                                <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                            </div>
                        ) : (
                            <div className="w-[14px]" />
                        )
                    )}
                </span>

                {/* Name */}
                <span className={`text-xs font-medium truncate ${isSpecies ? 'text-primary italic font-serif' : isGenome ? 'text-accent font-mono tracking-wider' : 'text-primary'}`}>
                    {node.name}
                </span>

                {/* Count Badge (hide for genome) */}
                {!isGenome && (
                    <span className="ml-auto text-[9px] font-mono text-secondary bg-surface border border-subtle px-1.5 rounded-full">
                        {node.count}
                    </span>
                )}
            </div>

            <AnimatePresence>
                {isOpen && hasChildren && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        {node.children.map((child, idx) => (
                            <TaxonNode key={idx} node={child} level={level + 1} onSelect={onSelect} />
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const TaxonomyTree = ({ onSelect }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/api/stats/taxonomy`);
                setData(response.data);
            } catch (err) {
                console.error("Failed to load taxonomy tree", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading) return <div className="h-[500px] flex items-center justify-center text-xs text-secondary uppercase tracking-widest bg-white border border-subtle rounded-xl">Loading Taxonomy...</div>;
    if (!data) return <div className="h-[500px] flex items-center justify-center text-xs text-secondary uppercase tracking-widest bg-white border border-subtle rounded-xl">No Taxonomy Data</div>;

    return (
        <div className="bg-white rounded-xl border border-subtle shadow-sm flex flex-col w-full h-[500px]">
            <div className="p-4 border-b border-subtle bg-surface/50">
                <h3 className="font-serif text-lg text-primary">Genomes with <span className="italic">Ku</span></h3>
                <div className="text-[10px] text-secondary uppercase tracking-widest mt-1">Browsable Taxonomy</div>
            </div>

            <div className="overflow-y-auto flex-1 p-2 custom-scrollbar">
                <TaxonNode node={data} level={0} onSelect={onSelect} />
            </div>
        </div>
    );
};

export default TaxonomyTree;
