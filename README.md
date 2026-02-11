# Fungal NHEJ Gene Identification
Fast identification of Ku70 and Ku80 NHEJ genes in fungal genomes.

Ku70 and Ku80 are key genes in the non-homologous end joining pathway, as the combined Ku70/Ku80 complex binds to double stranded DNA breaks and then recruits NHEJ repair machinery (the most important of which is DNA Ligase IV). The Ku genes are [often knocked out first in non-model fungal genetics](https://nhej.cultivarium.org/?page=knockouts) to eliminate NHEJ and shift repair towards the homology-directed repair process, thereby increasing the rate of on-target gene editing using HDR.

However, the Ku70/Ku80 genes and their protein products are often misannotated in diverse fungi on NCBI: in many fungal genomes they are simply annotated as ATP-dependent DNA helicases, and only in a minority of cases are actually annotated as Ku:

<img width="300" alt="image" src="https://github.com/user-attachments/assets/1211063a-4ceb-47c9-856f-956a7ad4eaf2" />

Here, we have assembled protein-domain HMM models that are specific for Ku70/Ku80 and a very simple Python script to identify the Ku genes in a given genome based on these domains.
To run, simply pass it a FASTA file of your genome's predicted proteins (`.faa`):
```
usage: identify_ku.py [-h] [--out_prefix OUT_PREFIX] input_file

Identify Ku70 and Ku80 proteins from a fungal protein FASTA file.

positional arguments:
  input_file            Input protein FASTA file (.faa, .fasta)

options:
  -h, --help            show this help message and exit
  --out_prefix OUT_PREFIX
                        Prefix for output files (default: based on input filename)
```

The output are both a FASTAS file and a TSV file containing the details of the identified Ku genes.

We have run this approach on all genomes in NCBI, and have shared a website to visualize those results at [nhej.cultivarium.com](nhej.cultivarium.com).

The raw results of running this script on all proteins in NCBI can also be found in [ku_proteins.csv](https://github.com/cultivarium/Fungal_NHEJ_Gene_Identification/blob/main/ku_proteins.csv).
