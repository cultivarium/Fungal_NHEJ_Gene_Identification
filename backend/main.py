from fastapi import FastAPI, HTTPException # Trigger reload
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
import os
import sys

# Add current directory to path to import data_loader
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from data_loader import loader

app = FastAPI()

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/search")
def search_genomes(q: str):
    if len(q) < 2:
        return []
    return loader.search_genomes(q)

@app.get("/api/genome/{accession}")
def get_genome(accession: str):
    data = loader.get_genome_data(accession)
    if "error" in data:
        raise HTTPException(status_code=404, detail="Genome not found")
    return data

@app.get("/api/architecture")
def get_architecture_genomes(name: str):
    genomes = loader.get_architectures_by_name(name)
    return genomes

@app.get("/api/literature")
def get_literature():
    return loader.get_all_literature()

@app.get("/api/stats/taxonomy")
def get_taxonomy_tree():
    return loader.get_taxonomy_tree()

@app.get("/api/stats/general")
def get_general_stats():
    return loader.get_general_stats()


@app.get("/api/reference/neurospora")
def get_neurospora_reference():
    data = loader.get_neurospora_reference()
    if "error" in data:
        raise HTTPException(status_code=404, detail=data["error"])
    return data

@app.get("/api/health")
def health_check():
    return {"status": "ok"}
