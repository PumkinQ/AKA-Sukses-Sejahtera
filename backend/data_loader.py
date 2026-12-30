import json
from pathlib import Path
from typing import Any

DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "dataset_clean.json"


def load_accounts() -> list[dict[str, Any]]:
    if not DATA_FILE.exists():
        raise FileNotFoundError(
            f"Dataset tidak ditemukan: {DATA_FILE}. "
            "Pastikan data/dataset_clean.json tersedia."
        )

    with DATA_FILE.open("r", encoding="utf-8") as file:
        payload = json.load(file)

    accounts = payload.get("accounts")
    if not isinstance(accounts, list) or not accounts:
        raise ValueError("Format dataset salah: properti 'accounts' harus berupa array berisi akun.")

    seen_ids = set()
    for index, account in enumerate(accounts):
        required = {"id", "label", "sequence"}
        if not isinstance(account, dict) or not required.issubset(account):
            raise ValueError(f"Data akun indeks {index} harus memiliki id, label, dan sequence.")

        account_id = str(account["id"])
        sequence = account["sequence"]
        if (
            not isinstance(sequence, list)
            or not sequence
            or not all(isinstance(item, str) and item for item in sequence)
        ):
            raise ValueError(f"Sequence akun {account_id} harus berupa array ID teman (string) yang tidak kosong.")
        if account_id in seen_ids:
            raise ValueError(f"ID akun duplikat: {account_id}")

        seen_ids.add(account_id)
        account["id"] = account_id
        # Selalu hitung dari sequence agar max_length tidak kedaluwarsa.
        account["max_length"] = len(sequence)

    return accounts


def get_account_by_id(accounts: list[dict[str, Any]], account_id: str) -> dict[str, Any]:
    for account in accounts:
        if account["id"] == account_id:
            return account
    raise ValueError(f"Akun '{account_id}' tidak ditemukan.")
