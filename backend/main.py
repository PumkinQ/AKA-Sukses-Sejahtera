from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from data_loader import load_accounts, get_account_by_id
from benchmark import run_one

app = FastAPI(
    title="LCS Benchmark API",
    description="API perbandingan LCS iteratif dan rekursif untuk proyek AKA.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Mode = Literal["iterative", "recursive", "both"]
Scenario = Literal["real", "best", "worst"]


class CompareRequest(BaseModel):
    account_a: str
    account_b: str
    input_size: int = Field(ge=1)
    mode: Mode
    scenario: Scenario


class BenchmarkRequest(BaseModel):
    account_a: str
    account_b: str
    mode: Mode
    scenario: Scenario
    sizes: list[int] = Field(min_length=1)


def get_pair(account_a: str, account_b: str):
    try:
        accounts = load_accounts()
        a = get_account_by_id(accounts, account_a)
        b = get_account_by_id(accounts, account_b)
        return a, b
    except (FileNotFoundError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


def validate_real_size(a: dict, b: dict, n: int, scenario: str):
    if scenario == "real" and n > min(a["max_length"], b["max_length"]):
        raise HTTPException(
            status_code=400,
            detail=f"Untuk Real SNAP, n maksimal {min(a['max_length'], b['max_length'])} untuk pasangan akun ini.",
        )


@app.get("/")
def root():
    return {"message": "LCS Benchmark API aktif", "docs": "/docs"}


@app.get("/api/accounts")
def accounts_endpoint():
    try:
        accounts = load_accounts()
    except (FileNotFoundError, ValueError) as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return {
        "accounts": [
            {
                "id": account["id"],
                "label": account["label"],
                "max_length": account["max_length"],
            }
            for account in accounts
        ]
    }


@app.post("/api/compare")
def compare_endpoint(payload: CompareRequest):
    a, b = get_pair(payload.account_a, payload.account_b)
    validate_real_size(a, b, payload.input_size, payload.scenario)

    try:
        result = run_one(
            a["sequence"], b["sequence"],
            payload.input_size, payload.mode, payload.scenario,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    lcs_length = result["lcs_length"]
    similarity = result["similarity_percent"]
    indicated = similarity >= 80.0

    return {
        "input_size": payload.input_size,
        "scenario": payload.scenario,
        "lcs_length": lcs_length,
        "similarity_percent": similarity,
        "is_bot_indicated": indicated,
        "bot_status_label": "Indikasi Bot" if indicated else "Normal",
        "iterative_ms": result["iterative_ms"],
        "recursive_ms": result["recursive_ms"],
        "warning": result["warning"],
    }


@app.post("/api/benchmark")
def benchmark_endpoint(payload: BenchmarkRequest):
    if any(not isinstance(n, int) or isinstance(n, bool) or n < 1 for n in payload.sizes):
        raise HTTPException(status_code=422, detail="Semua ukuran input harus bilangan bulat minimal 1.")

    a, b = get_pair(payload.account_a, payload.account_b)
    for n in payload.sizes:
        validate_real_size(a, b, n, payload.scenario)

    results = []
    warnings = []
    try:
        for n in sorted(set(payload.sizes)):
            result = run_one(
                a["sequence"], b["sequence"], n,
                payload.mode, payload.scenario,
            )
            results.append({key: result[key] for key in (
                "n", "lcs_length", "similarity_percent",
                "iterative_ms", "recursive_ms",
            )})
            if result["warning"] and result["warning"] not in warnings:
                warnings.append(result["warning"])
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {
        "scenario": payload.scenario,
        "mode": payload.mode,
        "warning": " ".join(warnings) if warnings else None,
        "results": results,
    }
