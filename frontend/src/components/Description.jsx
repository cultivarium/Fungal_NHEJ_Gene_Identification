export default function Description() {
    return (
        <div className="bg-white border border-subtle rounded-sm p-8 shadow-sm">
            <h3 className="text-xl font-serif text-primary mb-4 italic">About this database</h3>
            <div className="prose prose-sm font-light text-secondary max-w-none space-y-4 leading-relaxed text-justify">
                <p>
                    This database is for annotations of protein and gene sequences for the key genes in non-homologous end joining (NHEJ) across the Fungal kingdom. NHEJ-mutants are useful in fungal genetics for increased gene targeting success rates, but NHEJ genes such as Ku70, Ku80, and LIG4 are often misannotated in in public repositories like NCBI. We built an <a href="https://github.com/cultivarium/Fungal_NHEJ_Gene_Identification" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline font-medium">HMM-based approach</a> to identify Ku70/Ku80 homologs, and annotated these in Fungal genomes on NCBI.
                </p>
                <p>
                    We have also exhaustively curated the existing literature on NHEJ-knockouts (primarily Ku70/Ku80) across Fungi to document reported impacts of these knockouts on homology-directed repair and gene-targeting. These results are made available on the <a href="/knockouts" className="text-accent hover:underline font-medium">knockout database page</a>.
                </p>
            </div>
        </div>
    );
}
