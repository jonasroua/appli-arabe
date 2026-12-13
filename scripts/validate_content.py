#!/usr/bin/env python3
"""Vérifie les fichiers de contenu de l'appli (content/*.json).

Usage : python3 scripts/validate_content.py
Sort avec le code 1 s'il y a des erreurs.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"

REQUIRED_ITEM = ["id", "ar", "ar_tts", "he", "lat", "fr", "tokens"]
REQUIRED_LINE = ["id", "speaker", "voice", "ar", "ar_tts", "he", "lat", "fr"]

errors, warnings = [], []
all_ids = {}


def err(msg):
    errors.append(msg)


def check_unit(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    items_by_id = {}
    for lesson in data["lessons"]:
        lid = lesson["id"]
        lesson_ar_tokens = set()
        for it in lesson["items"]:
            for k in REQUIRED_ITEM:
                if k not in it or it[k] in ("", None, []):
                    err(f"{lid}/{it.get('id')} : champ manquant « {k} »")
            iid = it["id"]
            if iid in all_ids:
                err(f"id en double : {iid} ({all_ids[iid]} et {path.name})")
            all_ids[iid] = path.name
            items_by_id[iid] = it
            if it.get("gender") not in (None, "m", "f"):
                err(f"{iid} : gender invalide")
            if it.get("speaker") not in (None, "m", "f"):
                err(f"{iid} : speaker invalide")
            for t in it["tokens"]:
                lesson_ar_tokens.add(t["ar"])
        # paires
        for it in lesson["items"]:
            p = it.get("pair")
            if p:
                other = items_by_id.get(p)
                if not other:
                    err(f"{it['id']} : pair {p} introuvable dans la leçon")
                elif other.get("pair") != it["id"]:
                    err(f"{it['id']} ↔ {p} : la paire n'est pas réciproque")
        # grammaire
        g = lesson.get("grammar_note")
        if g and g.get("after_item") not in items_by_id:
            err(f"{lid} : grammar_note.after_item inconnu ({g.get('after_item')})")
        # dialogue
        for line in lesson.get("dialogue", {}).get("lines", []):
            for k in REQUIRED_LINE:
                if k not in line or line[k] in ("", None):
                    err(f"{lid}/{line.get('id')} : champ de dialogue manquant « {k} »")
            if line["id"] in all_ids:
                err(f"id en double : {line['id']}")
            all_ids[line["id"]] = path.name
        # build : chaque tuile doit exister dans les tokens d'une leçon déjà vue
        for b in lesson.get("exercises", {}).get("build", []):
            for tok in b["answer_tokens"] + b.get("extra_tokens", []):
                if tok not in KNOWN_TOKENS and tok not in lesson_ar_tokens:
                    err(f"{lid} build « {b['fr']} » : tuile inconnue « {tok} »")
            if "answer_he" in b:
                ah = b["answer_he"]
                if not isinstance(ah, str) or not ah.strip():
                    err(f"{lid} build « {b['fr']} » : answer_he vide")
                elif len(ah.split()) != len(b["answer_tokens"]):
                    err(f"{lid} build « {b['fr']} » : answer_he a {len(ah.split())} mot(s) pour {len(b['answer_tokens'])} tuile(s)")
        KNOWN_TOKENS.update(lesson_ar_tokens)
        # shadowing
        for sid in lesson.get("shadowing", []):
            if sid not in items_by_id:
                err(f"{lid} : shadowing id inconnu {sid}")
        n = len(lesson["items"])
        if not 6 <= n <= 10:
            warnings.append(f"{lid} : {n} éléments (recommandé : 6 à 10)")
    return data


KNOWN_TOKENS = set()

unit_files = sorted(CONTENT.glob("unit*.json"), key=lambda p: int(p.stem[4:]))
total_items = 0
for f in unit_files:
    d = check_unit(f)
    c = sum(len(l["items"]) for l in d["lessons"])
    total_items += c
    print(f"✓ {f.name} : {len(d['lessons'])} leçons, {c} éléments")

alpha = json.loads((CONTENT / "alphabet.json").read_text(encoding="utf-8"))
nl = 0
for g in alpha["groups"]:
    for L in g["letters"]:
        nl += 1
        if set(L["forms"]) != {"isolated", "initial", "medial", "final"}:
            err(f"alphabet {L['id']} : formes incomplètes")
        for ex in L["examples"]:
            ref = ex.get("item_ref")
            if ref and ref not in all_ids:
                err(f"alphabet {L['id']} : item_ref inconnu {ref}")
print(f"✓ alphabet.json : {len(alpha['groups'])} groupes, {nl} lettres")
print(f"Total : {total_items} éléments + {nl} lettres")

for w in warnings:
    print("⚠", w)
if errors:
    print(f"\n✗ {len(errors)} erreur(s) :")
    for e in errors:
        print("  -", e)
    sys.exit(1)
print("\nTout est valide ✓")
