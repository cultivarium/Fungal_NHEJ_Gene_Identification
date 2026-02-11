#!/usr/bin/env python3
import os
import sys
import argparse
import pyhmmer
import pandas as pd
from Bio import SeqIO
from collections import defaultdict
from typing import List, Tuple, Dict

# Global Config
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
KU_HMM_PATH = os.path.join(SCRIPT_DIR, "Ku.hmm")

def check_files():
    if not os.path.exists(KU_HMM_PATH):
        print(f"Error: Required HMM file not found: {KU_HMM_PATH}")
        print("Please ensure 'Ku.hmm' is in the same directory as this script.")
        sys.exit(1)

def classify_gene(architecture: str) -> dict:
    """
    Classify a gene as Ku70, Ku80, or candidate based on domain architecture.
    Logic matches backend/data_loader.py
    """
    domains = set(d.strip() for d in architecture.split(' - '))
    
    if 'Ku' not in domains:
        return {"type": "unknown", "status": "unknown", "priority": 99}
    
    has_ku_n = 'Ku_N' in domains
    has_ku_c = 'Ku_C' in domains
    has_sap = 'SAP' in domains
    has_pk_bind = 'Ku_PK_bind' in domains
    
    # Ku70 classification:
    if has_ku_c or has_sap:
        if has_ku_n:
             return {"type": "Ku70", "status": "complete", "priority": 1}
        return {"type": "Ku70", "status": "partial", "priority": 2}
    
    # Ku80 classification:
    if has_pk_bind:
        if has_ku_n:
            return {"type": "Ku80", "status": "complete", "priority": 1}
        return {"type": "Ku80", "status": "partial", "priority": 2}
    
    # Candidate Ku: has Ku but not indicative domains
    status = "complete" if has_ku_n else "partial"
    return {"type": "candidate", "status": status, "priority": 3}

def scan_proteins_chunk(proteins: List[Tuple[str, str]], alphabet, hmm_profiles) -> Dict[str, List[str]]:
    """
    Run pyhmmer on a chunk of (id, sequence) tuples.
    """
    if not proteins:
        return {}
        
    # Create digital sequences
    seqs = []
    for pid, seq_str in proteins:
        # Create a digital sequence
        # Ensure name is bytes
        digitized = pyhmmer.easel.TextSequence(name=pid.encode(), sequence=seq_str).digitize(alphabet)
        seqs.append(digitized)
        
    results = defaultdict(list)
    
    # Run hmmsearch
    for top_hits, hmm in zip(pyhmmer.hmmsearch(hmm_profiles, seqs), hmm_profiles):
        hmm_name = hmm.name.decode() if hmm.name else "Unknown"
        
        for hit in top_hits:
            for domain in hit.domains:
                 if domain.included: 
                    results[hit.name.decode()].append((domain.env_from, hmm_name))

    # Sort domains by position for each protein
    final_res = {}
    for pid, doms in results.items():
        doms.sort(key=lambda x: x[0])
        final_res[pid] = [d[1] for d in doms]
        
    return final_res

def process_protein_file(fasta_file, chunk_size=1000):
    print(f"Reading {fasta_file} in chunks of {chunk_size}...")
    alphabet = pyhmmer.easel.Alphabet.amino()
    
    # Load HMMs once
    with pyhmmer.plan7.HMMFile(KU_HMM_PATH) as hmm_file:
        hmm_profiles = list(hmm_file)

    candidates = []
    candidate_seqs = []
    
    current_chunk = []
    current_records = []
    
    total_processed = 0
    total_hits = 0
    
    def process_chunk(chunk_prot, chunk_recs):
        dom_map = scan_proteins_chunk(chunk_prot, alphabet, hmm_profiles)
        chunk_hits = []
        chunk_seqs = []
        
        for record in chunk_recs:
            pid = record.id
            if pid in dom_map:
                arch_str = " - ".join(dom_map[pid])
                classification = classify_gene(arch_str)
                
                if classification['type'] == 'unknown':
                    continue

                candidates.append({
                    "GeneID": pid,
                    "Architecture": arch_str,
                    "Type": classification['type'],
                    "Status": classification['status'],
                    "Priority": classification['priority']
                })
                
                # Add annotation to record description
                new_rec = record
                new_rec.description += f" [Type={classification['type']} Status={classification['status']} Arch={arch_str}]"
                chunk_seqs.append(new_rec)
        return chunk_seqs

    try:
        for record in SeqIO.parse(fasta_file, "fasta"):
            current_chunk.append((record.id, str(record.seq)))
            current_records.append(record)
            
            if len(current_chunk) >= chunk_size:
                hits = process_chunk(current_chunk, current_records)
                candidate_seqs.extend(hits)
                total_processed += len(current_chunk)
                total_hits += len(hits)
                print(f"Processed {total_processed} sequences... ({total_hits} hits found)", end='\r')
                current_chunk = []
                current_records = []
                
        # Process remaining
        if current_chunk:
            hits = process_chunk(current_chunk, current_records)
            candidate_seqs.extend(hits)
            total_processed += len(current_chunk)
            total_hits += len(hits)
    except Exception as e:
        print(f"\nError parsing FASTA file: {e}")
        sys.exit(1)

    print(f"\nFinished processing {total_processed} sequences.")
    return candidates, candidate_seqs

def main():
    parser = argparse.ArgumentParser(description="Identify Ku70 and Ku80 proteins from a fungal protein FASTA file.")
    parser.add_argument("input_file", help="Input protein FASTA file (.faa, .fasta)")
    parser.add_argument("--out_prefix", help="Prefix for output files (default: based on input filename)", default=None)
    
    args = parser.parse_args()
    
    check_files()
    
    # Determine outputs
    if args.out_prefix:
        prefix = args.out_prefix
    else:
        base = os.path.basename(args.input_file)
        prefix = os.path.splitext(base)[0]
        
    out_tsv = f"{prefix}_results.tsv"
    out_fasta = f"{prefix}_candidates.fasta"
    
    results, seqs = process_protein_file(args.input_file)
    
    # Sort results
    results.sort(key=lambda x: (x['Priority'], x['GeneID']))
    
    # Screen Output
    print("\n" + "="*80)
    print(f"RESULTS SUMMARY ({len(results)} hits)")
    print("="*80)
    print(f"{'GeneID':<30} | {'Type':<10} | {'Status':<10} | {'Architecture'}")
    print("-" * 80)
    
    for res in results:
        print(f"{res['GeneID']:<30} | {res['Type']:<10} | {res['Status']:<10} | {res['Architecture']}")
        
    print("-" * 80)
    
    # Write TSV
    if results:
        df = pd.DataFrame(results)
        # Reorder columns for aesthetics
        cols = ["GeneID", "Type", "Status", "Architecture", "Priority"]
        df = df[cols]
        df.to_csv(out_tsv, sep='\t', index=False)
        print(f"\n[+] Detailed results written to: {out_tsv}")
    else:
        print(f"\n[-] No candidates found.")
    
    # Write FASTA
    if seqs:
        SeqIO.write(seqs, out_fasta, "fasta")
        print(f"[+] Candidate sequences written to: {out_fasta}")

if __name__ == "__main__":
    main()
