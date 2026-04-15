import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api/config';
import { Search, Loader2 } from 'lucide-react';

const SearchBar = ({ onSelect }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [active, setActive] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    useEffect(() => {
        const fetchResults = async () => {
            if (query.length < 2) {
                setResults([]);
                return;
            }
            setLoading(true);
            try {
                const response = await axios.get(`${API_BASE_URL}/api/search?q=${query}`);
                setResults(response.data);
                setActiveIndex(-1);
            } catch (error) {
                console.error("Search failed", error);
            } finally {
                setLoading(false);
            }
        };

        const timeoutId = setTimeout(fetchResults, 150); // Faster debounce
        return () => clearTimeout(timeoutId);
    }, [query]);

    const handleKeyDown = (e) => {
        if (!results.length) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex(prev => (prev < results.length - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex(prev => (prev > 0 ? prev - 1 : -1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (activeIndex >= 0) {
                const selected = results[activeIndex];
                onSelect(selected.accession);
                setQuery(selected.species);
                setActive(false);
            }
        }
    };

    return (
        <div className="relative w-full max-w-2xl mx-auto z-50">
            <div
                className={`flex items-center bg-surface border border-subtle px-4 py-3 shadow-sm transition-all duration-200 ${active ? 'ring-1 ring-accent border-accent' : 'hover:border-secondary'}`}
            >
                <Search className="w-5 h-5 text-secondary mr-3" />
                <input
                    type="text"
                    className="bg-transparent border-none outline-none w-full text-primary placeholder-secondary font-sans text-lg"
                    placeholder="Search by species or accession..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setActive(true)}
                    onBlur={() => setTimeout(() => setActive(false), 200)}
                />
                {loading && <Loader2 className="w-5 h-5 text-accent animate-spin ml-2" />}
            </div>

            {results.length > 0 && active && (
                <div
                    className="absolute top-full left-0 right-0 border-x border-b border-subtle bg-surface shadow-xl overflow-hidden max-h-80 overflow-y-auto"
                >
                    {results.map((result, idx) => (
                        <div
                            key={result.accession}
                            className={`px-4 py-3 cursor-pointer transition-colors border-b border-subtle last:border-none ${idx === activeIndex ? 'bg-accent/10 border-l-4 border-l-accent pl-3' : 'hover:bg-subtle'}`}
                            onClick={() => {
                                onSelect(result.accession);
                                setQuery(result.species);
                                setActive(false);
                            }}
                        >
                            <div className="text-primary font-medium">{result.species}</div>
                            <div className="text-secondary text-sm font-mono opacity-60">{result.accession}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default SearchBar;
