import pandas as pd
import re
from typing import Dict, List, Optional

import os

# Define base directory (one level up from this file)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CSV_PATH = os.path.join(BASE_DIR, "Protein_domain_architectures.csv")
HITS_PATH = os.path.join(BASE_DIR, "ku.hits")
TAXONOMY_PATH = os.path.join(BASE_DIR, "fungi_taxonomy_small.csv")
LITERATURE_PATH = os.path.join(BASE_DIR, "literature.csv")
BLAST_KU70_PATH = os.path.join(BASE_DIR, "blast_ku70_short.tsv")
BLAST_KU80_PATH = os.path.join(BASE_DIR, "blast_ku80_short.tsv")
BLAST_LIG4_PATH = os.path.join(BASE_DIR, "blast_lig4_short.tsv")
LIG4_CSV_PATH = os.path.join(BASE_DIR, "Protein_domain_architectures_lig4.csv")


def classify_gene(architecture: str) -> dict:
    """
    Classify a gene as Ku70, Ku80, or candidate based on domain architecture.
    
    Classification rules:
    - Complete Ku70: Ku + Ku_N + Ku_C + SAP
    - Likely Ku70 (partial): Ku + Ku_C + SAP (without Ku_N)
    - Complete Ku80: Ku + Ku_N + Ku_PK_bind
    - Likely Ku80 (partial): Ku + Ku_PK_bind (without Ku_N)
    - Candidate: Ku only (no indicative domains)
    """
    domains = set(d.strip() for d in architecture.split(' - '))
    
    # Early check for Ku-related domains OR Lig4 domains
    # If neither are present, it's unknown.
    has_ku = 'Ku' in domains
    has_lig4 = 'DNA_ligase_A_N' in domains and 'DNA_ligase_A_M' in domains
    
    if not has_ku and not has_lig4:
        return {"type": "unknown", "status": "unknown", "priority": 99}
    
    has_ku_n = 'Ku_N' in domains
    has_ku_c = 'Ku_C' in domains
    has_sap = 'SAP' in domains
    has_pk_bind = 'Ku_PK_bind' in domains
    
    # Ku70 classification:
    # Rule: If it has (Ku_C OR SAP), it is listed as Ku70.
    # "Complete": has (Ku_C OR SAP) AND Ku AND Ku_N. 
    # "Likely" (partial): has (Ku_C OR SAP) AND Ku (without Ku_N).
    if has_ku_c or has_sap:
        if has_ku_n:
             return {"type": "Ku70", "status": "complete", "priority": 1}
        return {"type": "Ku70", "status": "partial", "priority": 2}
    
    # Ku80 classification:
    # Rule: If it has Ku_PK_bind, it is listed as Ku80.
    # "Complete": has Ku + Ku_PK_bind + Ku_N.
    # "Likely" (partial): has Ku + Ku_PK_bind (without Ku_N).
    if has_pk_bind:
        if has_ku_n:
            return {"type": "Ku80", "status": "complete", "priority": 1}
        return {"type": "Ku80", "status": "partial", "priority": 2}
    
    # Lig4 classification:
    # All candidates must have DNA_ligase_A_N and DNA_ligase_A_M.
    if 'DNA_ligase_A_N' in domains and 'DNA_ligase_A_M' in domains:
        aux_domains = {'DNA_ligase_A_C', 'BRCT_2', 'BRCT'}
        present_aux = len(domains.intersection(aux_domains))
        
        if present_aux >= 2:
            return {"type": "Lig4", "status": "complete", "priority": 1}
        elif present_aux == 1:
            return {"type": "Lig4", "status": "partial", "priority": 2}
        else:
            return {"type": "candidate", "status": "partial", "priority": 3} # Lig4 Candidate

    # Candidate Ku: has Ku but not indicative domains
    status = "complete" if has_ku_n else "partial"
    return {"type": "candidate", "status": status, "priority": 3}


class DataLoader:
    def __init__(self):
        # 1. Load basic architectures
        self.df = pd.read_csv(CSV_PATH)
        
        # Load Lig4 architectures and merge
        if os.path.exists(LIG4_CSV_PATH):
            try:
                lig4_df = pd.read_csv(LIG4_CSV_PATH)
                self.df = pd.concat([self.df, lig4_df], ignore_index=True)
                print(f"Loaded {len(lig4_df)} Lig4 entries.")
            except Exception as e:
                print(f"Error loading Lig4 CSV: {e}")
        else:
            print(f"Warning: {LIG4_CSV_PATH} not found.")
        
        # 2. Extract and sanitize species name
        # "Protein Desc [Species Name Strain]" -> "Species Name"
        self.df['species_full'] = self.df['description'].str.extract(r'\[(.*?)\]')
        # Truncate to binomial (first two words) for taxonomy matching
        self.df['species_binomial'] = self.df['species_full'].str.split().str[:2].str.join(' ')
        
        # 3. Load Taxonomy and join
        try:
            self.tax_df = pd.read_csv(TAXONOMY_PATH)
            # Ensure no duplicates in tax_df for joining
            tax_clean = self.tax_df.drop_duplicates(subset=['species'])
            self.df = self.df.merge(tax_clean, left_on='species_binomial', right_on='species', how='left')
        except FileNotFoundError:
            print(f"Warning: {TAXONOMY_PATH} not found.")
            for col in ['kingdom', 'phylum', 'class', 'order', 'family', 'genus']:
                self.df[col] = None

        # 4. Load detailed domain hits and lengths
        self.hits_data, self.protein_lengths = self._parse_hits(HITS_PATH)
        
        # 5. Architecture Frequencies
        self.arch_counts = self.df.groupby('architecture')['genome'].nunique().to_dict()
        
        # 6. Sidebar Mapping
        self.arch_to_genomes = {}
        grouped = self.df.groupby('architecture')
        for arch, group in grouped:
            unique_genomes = group[['genome', 'species_full']].drop_duplicates().to_dict('records')
            self.arch_to_genomes[arch] = [
                {"accession": g['genome'], "species": g['species_full']} 
                for g in unique_genomes
            ]

        # 7. Load Literature Data
        self.literature_data = self._load_literature(LITERATURE_PATH)

        # 8. Load BLAST Results
        self.blast_hits = {}
        self._load_blast_results(BLAST_KU70_PATH, "Ku70")
        self._load_blast_results(BLAST_KU80_PATH, "Ku80")
        self._load_blast_results(BLAST_LIG4_PATH, "Lig4")


        # 9. Load Gene Info from CSV
        self.gene_info_map = {}
        self._load_gene_info()

        print(f"Loaded {len(self.df)} rows. Joined {self.df['phylum'].notna().sum()} rows with taxonomy. Loaded {len(self.literature_data)} literature entries. Loaded {len(self.gene_info_map)} gene info entries.")

        # 10. Build Sequence Aliases (Map missing IDs to available ones for same species/type)
        self.sequence_aliases = {}
        self._build_sequence_aliases()
        print(f"Built {len(self.sequence_aliases)} sequence aliases. Loaded {len(self.blast_hits)} blast queries.")

    def _build_sequence_aliases(self):
        """
        Many entries in the CSV (e.g. RefSeq XP_*) do not have sequences in the FASTA files,
        but equivalent entries (e.g. GenBank ATZ_*) for the same species do.
        We map missing IDs to available IDs of the same species and classification.
        """
        from collections import defaultdict
        
        # 1. Index available sequences by (species, type, status)
        available = defaultdict(list)
        
        # Iterate over unique targets in DF to find what we have
        # We need access to architecture to classify
        # Valid rows are those in self.sequences
        
        # Create a subset of df for faster iteration
        # We only care about rows where target is in self.sequences
        
        # It's faster to iterate over the DF once
        for _, row in self.df.iterrows():
            pid = row['target']
            if pid in self.gene_info_map:
                species = row.get('species_binomial')
                if not species: continue
                
                arch = row.get('architecture', '')
                cls = classify_gene(arch)
                key = (species, cls['type'], cls['status'])
                
                # Avoid duplicates
                if pid not in available[key]:
                    available[key].append(pid)
                    
        # 2. Find missing IDs and assign aliases
        for _, row in self.df.iterrows():
            pid = row['target']
            if pid not in self.gene_info_map:
                species = row.get('species_binomial')
                if not species: continue
                
                arch = row.get('architecture', '')
                cls = classify_gene(arch)
                key = (species, cls['type'], cls['status'])
                
                candidates = available.get(key)
                if candidates:
                    # Use the first one as alias
                    self.sequence_aliases[pid] = candidates[0]

    def _load_gene_info(self):
        """
        Load gene metadata from Protein_gene_information.csv
        Columns: ,protein_id,gene,annotation,location,contig,length
        """
        info_path = os.path.join(BASE_DIR, "Protein_gene_information.csv")
        try:
            # Read CSV
            info_df = pd.read_csv(info_path)
            
            # Iterate and build map
            for _, row in info_df.iterrows():
                protein_id = str(row['protein_id']).strip()
                # gene column maps to locus_tag
                locus_tag = str(row['gene']).strip() if pd.notna(row['gene']) else "N/A"
                location = str(row['location']).strip() if pd.notna(row['location']) else ""
                contig = str(row['contig']).strip() if pd.notna(row['contig']) else "Unknown"
                
                self.gene_info_map[protein_id] = {
                    "locus_tag": locus_tag,
                    "location": location,
                    "contig": contig,
                    "length": int(row['length']) if pd.notna(row['length']) else 0
                }
                
        except FileNotFoundError:
            print(f"Warning: {info_path} not found.")

    def _parse_hits(self, hits_path: str) -> tuple:
        hits = {}
        lengths = {}
        try:
            with open(hits_path, 'r') as f:
                for line in f:
                    if line.startswith('#'):
                        continue
                    parts = line.split()
                    if len(parts) < 22:
                        continue
                    
                    target_name = parts[0]
                    tlen = int(parts[2])
                    query_name = parts[3]
                    e_value = float(parts[6])
                    env_from = int(parts[19])
                    env_to = int(parts[20])
                    
                    lengths[target_name] = tlen
                    
                    if target_name not in hits:
                        hits[target_name] = []
                    
                    hits[target_name].append({
                        "domain": query_name,
                        "e_value": e_value,
                        "start": env_from,
                        "end": env_to
                    })
        except FileNotFoundError:
            print(f"Warning: {hits_path} not found.")
            
        return hits, lengths

    def _load_blast_results(self, path: str, hit_type: str):
        """Parse BLAST TSV output."""
        try:
            with open(path, 'r') as f:
                for line in f:
                    parts = line.strip().split('\t')
                    if len(parts) < 4:
                        continue
                        
                    query_id = parts[0]
                    subject_id = parts[1]
                    pident = float(parts[2])
                    evalue = float(parts[3])
                    
                    # Extract species name from title if possible
                    # Format: qseqid sseqid pident evalue stitle
                    title = parts[4] if len(parts) > 4 else subject_id
                    
                    # Try to extract species from OS=... if present
                    species = "Unknown"
                    if "OS=" in title:
                        try:
                            # Split by OS= and take the part until OX=, GN=, PE=, or end of string
                            after_os = title.split("OS=", 1)[1]
                            # Clean up common delimiters
                            for delimiter in [" OX=", " GN=", " PE=", " SV="]:
                                if delimiter in after_os:
                                    after_os = after_os.split(delimiter)[0]
                            species = after_os.strip()
                        except IndexError:
                            pass
                    
                    hit_data = {
                        "subject_id": subject_id,
                        "identity": pident,
                        "e_value": evalue,
                        "species": species,
                        "title": title,
                        "type": hit_type
                    }
                    
                    if query_id not in self.blast_hits:
                        self.blast_hits[query_id] = []
                    
                    self.blast_hits[query_id].append(hit_data)
                    
        except FileNotFoundError:
            print(f"Warning: {path} not found.")

    def _load_literature(self, lit_path: str) -> Dict[str, List[dict]]:
        """Load literature.csv into a dict keyed by species name."""
        literature = {}
        try:
            lit_df = pd.read_csv(lit_path)  # Comma-separated
            for _, row in lit_df.iterrows():
                species = str(row.get('Species', '')).strip()
                if not species:
                    continue
                
                entry = {
                    "wt_rate": str(row.get('WT', '')).strip(),
                    "ku_delta_rate": str(row.get('Ku_delta', '')).strip(),
                    "paper_url": str(row.get('Paper', '')).strip(),
                    "title": str(row.get('Title', '')).strip() if pd.notna(row.get('Title')) else "View Paper",
                    "genes": str(row.get('Genes', '')).strip() if pd.notna(row.get('Genes')) else "",
                    "notes": str(row.get('notes', '')).strip() if pd.notna(row.get('notes')) else "",
                    "homology_length": str(row.get('Homolog arm length', '')).strip() if pd.notna(row.get('Homolog arm length')) else "",
                    "phenotypes": str(row.get('Phenotypes', '')).strip() if pd.notna(row.get('Phenotypes')) else "",
                    "specialized_methods": str(row.get('Specialized methods', '')).strip() if pd.notna(row.get('Specialized methods')) else ""
                }
                
                # Some species may have multiple papers
                if species not in literature:
                    literature[species] = []
                literature[species].append(entry)
                
        except FileNotFoundError:
            print(f"Warning: {lit_path} not found.")
        except Exception as e:
            print(f"Warning: Failed to load literature: {e}")
            
        return literature

    def search_genomes(self, query: str) -> List[dict]:
        query = query.lower()
        mask = (
            self.df['genome'].str.lower().str.contains(query, na=False) |
            self.df['species_full'].str.lower().str.contains(query, na=False)
        )
        results = self.df[mask][['genome', 'species_full']].drop_duplicates().head(20)
        
        return [
            {"accession": row['genome'], "species": row['species_full'] or "Unknown"}
            for _, row in results.iterrows()
        ]

    def get_genome_data(self, accession: str) -> dict:
        genome_df = self.df[self.df['genome'] == accession].copy()
        if genome_df.empty:
            return {"error": "Genome not found"}
 
        genome_df = genome_df.sort_values(by='position')
        
        # Build robust taxonomy string
        first_row = genome_df.iloc[0]
        tax_parts = []
        for col in ['phylum', 'class', 'order', 'family', 'genus']:
            val = first_row[col]
            if pd.notna(val) and str(val).lower() != 'nan':
                tax_parts.append(str(val))
        
        taxonomy_str = " > ".join(tax_parts) if tax_parts else "Fungi"
 
        hits = []
        for _, row in genome_df.iterrows():
            target_id = row['target']
            position = int(row['position'])
            description = row['description']
            arch_str = row['architecture']
            
            target_hits = self.hits_data.get(target_id, [])
            
            # Get Sequence Info
            info = self.gene_info_map.get(target_id, {})
            # Prefer length from CSV if available, else fall back to hits parser
            length = info.get("length", 0)
            if not length:
                length = self.protein_lengths.get(target_id, 0)

            frequency = self.arch_counts.get(arch_str, 1)
            
            # Get BLAST data
            blast_results = self.blast_hits.get(target_id, [])
            if not blast_results:
                alias = self.sequence_aliases.get(target_id)
                if alias:
                    blast_results = self.blast_hits.get(alias, [])
                    if target_id == "XP_001545469.2":
                         print(f"DEBUG: Aliased {target_id} to {alias}. Found {len(blast_results)} blast hits.")
            # Sort by identity descending
            blast_results.sort(key=lambda x: x['identity'], reverse=True)
            
            best_hit = blast_results[0] if blast_results else None
            
            # Classify gene based on architecture
            classification = classify_gene(arch_str)
            
            # Get Sequence Info
            info = self.gene_info_map.get(target_id, {})
            ncbi_contig = info.get("contig", "")
            ncbi_location = info.get("location", "")
            ncbi_locus_tag = info.get("locus_tag", "")
            # DNA/Protein sequences strictly no longer served from backend
            
            
            hits.append({
                "id": target_id,
                "position": position,
                "length": length,
                "description": description,
                "architecture": arch_str,
                "frequency": frequency,
                "domains": target_hits,
                "ncbi_link": f"https://www.ncbi.nlm.nih.gov/protein/{target_id}",
                "classification": classification,
                "blast_hits": blast_results,
                "best_hit": best_hit,
                # New fields from CSV
                "ncbi_contig": ncbi_contig,
                "ncbi_location": ncbi_location,
                "ncbi_locus_tag": ncbi_locus_tag
            })
        
        # Sort hits: complete first, then partial, then candidates
        hits.sort(key=lambda h: (h['classification']['priority'], h['position']))
 
        # Look up literature for this species
        species_binomial = first_row.get('species_binomial', '')
        literature = self.literature_data.get(species_binomial, [])
 
        return {
            "accession": accession,
            "species": first_row['species_full'] or "Unknown",
            "taxonomy": taxonomy_str,
            "hits": hits,
            "literature": literature
        }

    def get_architectures_by_name(self, arch_name: str) -> List[dict]:
        return self.arch_to_genomes.get(arch_name, [])

    def get_all_literature(self) -> List[dict]:
        """Return flattened literature data for the graph."""
        flat_list = []
        for species, papers in self.literature_data.items():
            # Find best genome for this species
            # partial match on species name in df? or exact match on tax name?
            # The literature.csv has "Species" which we keyed by.
            # self.df has 'species_binomial'.
            
            # Filter df for this species
            spec_genomes = self.df[self.df['species_binomial'] == species]['genome'].unique()
            
            best_genome = None
            if len(spec_genomes) > 0:
                # Prioritize GCF_
                gcfs = [g for g in spec_genomes if str(g).startswith('GCF_')]
                if gcfs:
                    best_genome = gcfs[0]
                else:
                    best_genome = spec_genomes[0]
            
            for paper in papers:
                entry = paper.copy()
                entry["species"] = species
                entry["genome_accession"] = best_genome
                flat_list.append(entry)
        return flat_list

    def get_neurospora_reference(self) -> dict:
        """Get Neurospora crassa Ku70 and Ku80 domain architectures."""
        # Find Neurospora crassa genomes
        mask = self.df['species_binomial'] == 'Neurospora crassa'
        nc_rows = self.df[mask]
        
        if nc_rows.empty:
            return {"error": "Neurospora crassa not found in dataset"}

        # We take the first genome found, or compile hits from all matching genomes (they should be identical usually for ref)
        # For simplicity, let's group by target (protein) and classify.
        
        ku70_ref = None
        ku80_ref = None
        
        # Iterate over all hits in N. crassa
        # We need to find the "best" example of Ku70 and Ku80.
        # Ideally "Complete".
        
        candidates = []
        
        for _, row in nc_rows.iterrows():
            target_id = row['target']
            arch_str = row['architecture']
            length = self.protein_lengths.get(target_id, 0)
            target_hits = self.hits_data.get(target_id, [])
            classification = classify_gene(arch_str)
            
             # Get Sequence Info
            info = self.gene_info_map.get(target_id, {})
            ncbi_contig = info.get("contig", "")
            
            gene_doc = {
                "id": target_id,
                "length": length,
                "architecture": arch_str,
                "domains": target_hits,
                "classification": classification,
                "ncbi_contig": ncbi_contig
            }
            candidates.append(gene_doc)

        # Select best Ku70
        ku70s = [c for c in candidates if c['classification']['type'] == 'Ku70']
        ku70s.sort(key=lambda x: x['classification']['priority'])
        if ku70s:
            ku70_ref = ku70s[0]

        # Select best Ku80
        ku80s = [c for c in candidates if c['classification']['type'] == 'Ku80']
        ku80s.sort(key=lambda x: x['classification']['priority'])
        if ku80s:
            ku80_ref = ku80s[0]

        return {
            "species": "Neurospora crassa",
            "genome_accession": nc_rows.iloc[0]['genome'],
            "Ku70": ku70_ref,
            "Ku80": ku80_ref
        }

    def get_general_stats(self) -> dict:
        """
        Get general database statistics.
        """
        # Count classifications effectively by iterating once or using vector operations if possible
        # Since we compute classification on the fly in `get_genome_data`, we might not have it pre-computed in DF.
        # However, we can re-apply the classification logic or iterate over the DF.
        # Iterating over 13k rows is fast enough.
        
        ku70_count = 0
        ku80_count = 0
        lig4_count = 0
        candidate_count = 0
        
        for arch in self.df['architecture']:
            cls = classify_gene(arch)
            if cls['type'] == 'Ku70':
                ku70_count += 1
            elif cls['type'] == 'Ku80':
                ku80_count += 1
            elif cls['type'] == 'Lig4':
                lig4_count += 1
            elif cls['type'] == 'candidate':
                candidate_count += 1
                
        # Count literature papers
        total_papers = sum(len(papers) for papers in self.literature_data.values())

        return {
            "genomes": self.df['genome'].nunique(),
            "species": self.df['species_binomial'].nunique(),
            "ku70_genes": ku70_count,
            "ku80_genes": ku80_count,
            "lig4_genes": lig4_count,
            "candidate_genes": candidate_count,
            "literature_papers": total_papers
        }
    
    def get_taxonomy_tree(self) -> dict:
        """
        Build a hierarchical tree of fungal taxonomy showing genome counts.
        Returns a recursive dict structure.
        """
        # 1. Get unique genomes with their taxonomy
        # We want to count distinct 'genome' accessions per tax node
        cols = ['genome', 'phylum', 'class', 'order', 'family', 'genus', 'species_binomial']
        
        # Ensure we have these columns (they are added in __init__ merge)
        available_cols = [c for c in cols if c in self.df.columns]
        tax_df = self.df[available_cols].drop_duplicates()
        
        # Root node
        tree = {
            "name": "Fungi",
            "rank": "kingdom",
            "count": tax_df['genome'].nunique(),
            "children": []
        }
        
        # Helper to recursively build tree
        def build_level(df, level_name, next_levels):
            nodes = []
            if not next_levels:
                return nodes
                
            current_rank = next_levels[0]
            
            # Group by current rank
            # Filter out NaNs for this rank
            valid = df[df[current_rank].notna()]
            
            for name, group in valid.groupby(current_rank):
                node = {
                    "name": name,
                    "rank": current_rank,
                    "count": group['genome'].nunique(),
                    "children": build_level(group, name, next_levels[1:])
                }
                nodes.append(node)
            
            # Sort by count desc
            nodes.sort(key=lambda x: x['count'], reverse=True)
            return nodes

        levels = ['phylum', 'class', 'order', 'family', 'genus', 'species_binomial', 'genome']
        tree['children'] = build_level(tax_df, "Fungi", levels)
        
        return tree

loader = DataLoader()
