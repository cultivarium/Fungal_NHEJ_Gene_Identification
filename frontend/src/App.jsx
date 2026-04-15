import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from './api/config';
import SearchBar from './components/SearchBar';
import GenomeView from './components/GenomeView';
import SimilarGenomesPanel from './components/SimilarGenomesPanel';
import DashboardGraph from './components/DashboardGraph';
import ReferenceDomains from './components/ReferenceDomains';
import TaxonomyTree from './components/TaxonomyTree';
import Footer from './components/Footer';
import Description from './components/Description';
import Stats from './components/Stats';
import KnockoutsDatabase from './components/KnockoutsDatabase';
import { FlaskConical } from 'lucide-react';

import logo from './assets/logo.png';

function App() {
  const [genomeData, setGenomeData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedArch, setSelectedArch] = useState(null);
  const [selectedGeneHits, setSelectedGeneHits] = useState(null); // State for displaying hits in sidebar
  const [activeFilters, setActiveFilters] = useState([]); // State for Ku70/80 filters
  const [currentPage, setCurrentPage] = useState('home'); // 'home', 'genome', 'knockouts'

  const fetchGenome = async (accession) => {
    setLoading(true);
    setGenomeData(null);
    setSelectedArch(null);
    setSelectedGeneHits(null);
    setActiveFilters([]); // Reset filters based on new search
    setCurrentPage('genome');
    try {
      const response = await axios.get(`${API_BASE_URL}/api/genome/${accession}`);
      setGenomeData(response.data);
    } catch (error) {
      console.error("Failed to fetch genome data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleRoute = () => {
      const path = window.location.pathname;
      const params = new URLSearchParams(window.location.search);
      const genomeParam = params.get('genome');

      if (path === '/knockouts') {
        setCurrentPage('knockouts');
        setGenomeData(null);
        setSelectedArch(null);
        setSelectedGeneHits(null);
      } else if (genomeParam) {
        fetchGenome(genomeParam);
      } else {
        setCurrentPage('home');
        setGenomeData(null);
        setSelectedArch(null);
        setSelectedGeneHits(null);
      }
    };

    // Initial check on mount
    handleRoute();

    window.addEventListener('popstate', handleRoute);
    return () => window.removeEventListener('popstate', handleRoute);
  }, []);

  const handleSelect = async (accession) => {
    const newUrl = `/?genome=${accession}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
    fetchGenome(accession);
  };

  const handleNavigateKnockouts = () => {
    window.history.pushState({ path: '/knockouts' }, '', '/knockouts');
    setCurrentPage('knockouts');
    setGenomeData(null);
    setSelectedArch(null);
    setSelectedGeneHits(null);
  };

  const handleNavigateHome = () => {
    window.history.pushState({ path: '/' }, '', '/');
    setCurrentPage('home');
    setGenomeData(null);
    setSelectedArch(null);
    setSelectedGeneHits(null);
  };

  const handleShowSimilar = (arch) => {
    setSelectedArch(arch);
    setSelectedGeneHits(null); // Clear hits view
  };

  const handleShowHits = (hits, geneId) => {
    setSelectedGeneHits({ hits, geneId });
    setSelectedArch(null); // Clear arch view
  };

  return (
    <div className="min-h-screen w-full bg-surface/50 selection:bg-accent/20 selection:text-accent flex flex-col items-center font-sans text-primary">

      {/* Cultivarium Header */}
      <header className="w-full border-b border-white/10 py-4 px-8 flex items-center gap-4 bg-header-bg text-white shadow-sm z-[100] sticky top-0">
        <div className="flex items-center gap-6 shrink-0">
          <a href="https://www.cultivarium.org" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 group cursor-pointer no-underline">
            <img src={logo} alt="Cultivarium" className="h-7 brightness-0 invert" />
          </a>
          <div className="h-5 w-px bg-white/20" />
          <button
            onClick={handleNavigateHome}
            className="font-serif text-xl font-light text-white hover:text-white/80 transition-colors tracking-wide"
          >
            Fungal <span className="italic">Ku</span> gene database
          </button>
        </div>

        {/* SearchBar in header - Show on genome view, positioned after title */}
        {(currentPage === 'genome' || loading) && (
          <div className="flex-1 max-w-2xl ml-6">
            <SearchBar onSelect={handleSelect} />
          </div>
        )}

        {/* Navigation Links - stays on the right */}
        <nav className="flex items-center gap-4 ml-auto shrink-0">
          <button
            onClick={handleNavigateKnockouts}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${currentPage === 'knockouts'
              ? 'bg-white/20 text-white'
              : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
          >
            <FlaskConical size={16} />
            Knockouts Database
          </button>
        </nav>
      </header>

      {/* Dashboard / Home Page */}
      {currentPage === 'home' && !loading && (
        <div className="w-full max-w-[1400px] px-6 pt-12 pb-20 flex flex-col items-center">

          <div className="text-center mb-10 w-full">
            <h1 className="text-3xl md:text-5xl font-serif font-light text-primary mb-3 tracking-tight">
              Fungal <span className="italic text-accent">Ku</span> gene database
            </h1>
            <p className="text-xs text-secondary font-light uppercase tracking-widest max-w-2xl mx-auto mb-8 opacity-70">
              Search for Ku70/Ku80 genes identified across fungal genomes
            </p>

            <div className="max-w-2xl mx-auto mb-10">
              <SearchBar onSelect={handleSelect} />
            </div>
          </div>


          {/* New Dashboard Layout */}
          <div className="w-full grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-x-8 gap-y-8 items-start">

            {/* Left Column */}
            <div className="w-full flex flex-col gap-8">

              {/* Description and Stats Row */}
              <div className="flex flex-col lg:flex-row gap-8 items-start w-full">
                <div className="flex-[1.6]">
                  <Description />
                </div>
                <div className="flex-[0.4] flex justify-center lg:justify-end">
                  <Stats />
                </div>
              </div>

              <DashboardGraph onSelect={handleSelect} />
            </div>

            {/* Right Column: Reference & Taxonomy */}
            <div className="w-full flex flex-col gap-8 sticky top-24">
              <ReferenceDomains onSelect={handleSelect} />
              <TaxonomyTree onSelect={handleSelect} />
            </div>

          </div>

        </div>
      )}

      {/* Knockouts Database Page */}
      {currentPage === 'knockouts' && (
        <KnockoutsDatabase onNavigateHome={handleNavigateHome} />
      )}

      {/* Main Content Areas - Genome View */}
      {currentPage === 'genome' && (
        <div className="w-full max-w-[1700px] flex-1 flex flex-col bg-white shadow-sm my-6 rounded-sm min-h-[80vh]">

          {/* Taxonomy & Species Header (Full Width - Left Aligned) */}
          {genomeData && !loading && (
            <div className="w-full max-w-[1600px] mx-auto px-8 pt-10 pb-6 border-b border-subtle">
              <h2 className="text-4xl md:text-5xl font-serif font-light text-primary italic mb-3 tracking-tight">{genomeData.species}</h2>
              <div className="text-[11px] font-mono text-secondary uppercase tracking-[0.15em] flex items-center gap-3">
                <span className="opacity-70 font-semibold">{genomeData.taxonomy || "Fungi"}</span>
                <span className="w-1 h-1 rounded-full bg-accent/50" />
                <span className="opacity-70 tracking-widest bg-subtle/50 px-2 py-0.5 rounded-sm">{genomeData.accession}</span>
              </div>
            </div>
          )}

          <div className="w-full grid grid-cols-1 lg:grid-cols-[1fr_35%] items-start gap-8 px-8 pb-20 max-w-[1600px] mx-auto mt-8">
            {/* Left Column: Genome View */}
            <main className="w-full">
              {loading ? (
                <div className="mt-32 flex flex-col items-center gap-4">
                  <div className="w-10 h-10 border-2 border-subtle border-t-accent rounded-full animate-spin"></div>
                  <span className="text-xs font-mono text-secondary uppercase tracking-widest">Loading Genome Data...</span>
                </div>
              ) : (
                <GenomeView
                  data={genomeData}
                  onShowSimilar={handleShowSimilar}
                  onShowHits={handleShowHits}
                  activeFilters={activeFilters}
                />
              )}
            </main>

            {/* Right Column: Sidebar / Filter Panel */}
            {genomeData && !loading && (
              <aside className="sticky top-[100px] h-fit border border-subtle bg-surface/50 rounded-sm p-4 shadow-sm">
                <SimilarGenomesPanel
                  architecture={selectedArch}
                  selectedGeneHits={selectedGeneHits}
                  genomeData={genomeData} // Pass full data to show stats/filters
                  onSelectGenome={handleSelect}
                  onClose={() => { setSelectedArch(null); setSelectedGeneHits(null); }}
                  onFilterChange={setActiveFilters}
                />
              </aside>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default App;
