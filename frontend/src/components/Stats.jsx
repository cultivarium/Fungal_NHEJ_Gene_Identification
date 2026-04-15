import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api/config';

export default function Stats() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Determine the URL to fetch from
        // In production (relative path ''), we need to be careful if we are on a subpath, but usually API_BASE_URL handles the prefix.
        // If API_BASE_URL is empty string, axios.get('/api/...') works relative to current domain.
        const fetchStats = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/api/stats/general`);
                setStats(response.data);
            } catch (error) {
                console.error("Failed to load stats", error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) return (
        <div className="py-6 border-t border-b border-subtle my-6 flex justify-center">
            <span className="text-[10px] uppercase tracking-widest text-secondary animate-pulse">Loading Statistics...</span>
        </div>
    );

    if (!stats) return null;

    const StatItem = ({ label, value, sub }) => (
        <div className="flex flex-col">
            <span className="text-3xl font-serif text-primary">{(value !== undefined && value !== null) ? value.toLocaleString() : '-'}</span>
            <span className="text-[10px] uppercase tracking-widest text-secondary font-mono mt-1">{label}</span>
            {sub && <span className="text-[10px] text-secondary/60 mt-0.5">{sub}</span>}
        </div>
    );

    return (
        <div className="bg-white border border-subtle rounded-sm p-6 shadow-sm flex flex-col min-w-[320px]">
            <h3 className="text-sm font-mono uppercase tracking-widest text-secondary mb-4 pb-2 border-b border-subtle">
                Statistics
            </h3>

            <div className="grid grid-cols-2 gap-x-4 gap-y-6">
                <StatItem label="Genomes" value={stats.genomes} />
                <StatItem label="Species" value={stats.species} />

                <StatItem label="Ku70 Genes" value={stats.ku70_genes} sub="Complete & Partial" />
                <StatItem label="Ku80 Genes" value={stats.ku80_genes} sub="Complete & Partial" />
                <StatItem label="Lig4 Genes" value={stats.lig4_genes} sub="Complete & Partial" />

                <StatItem label="Candidates" value={stats.candidate_genes} sub="Unclassified" />
                <StatItem label="Literature" value={stats.literature_papers} sub="Papers processed" />
            </div>

            <a
                href="/knockouts"
                className="mt-6 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg text-amber-700 font-medium text-sm hover:from-amber-100 hover:to-orange-100 hover:border-amber-300 transition-all group"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform">
                    <path d="M10 2v6.31M14 2v6.31M6.27 7.39a7 7 0 1 0 11.46 0" />
                    <path d="M12 22v-7" />
                    <path d="M9 15l3 3 3-3" />
                </svg>
                View Knockouts Database
            </a>
        </div>
    );
}
