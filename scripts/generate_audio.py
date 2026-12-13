#!/usr/bin/env python3
"""Génère l'audio MP3 de chaque élément de leçon avec edge-tts (SPEC.md § 3).

Usage : python scripts/generate_audio.py [--force] [--root CHEMIN]
- Lit content/*.json (items des leçons + répliques des dialogues).
- Texte envoyé : ar_tts (jamais ar).
- Voix : Sana si speaker == "f" ou gender == "f" (items), ou voice == "f" (dialogues) ; sinon Taim.
- Deux vitesses : assets/audio/{id}.mp3 (+0%) et assets/audio/{id}_slow.mp3 (-30%).
- Ne régénère que les fichiers absents, sauf avec --force.
- Écrit assets/audio/manifest.json et liste les échecs à la fin.
"""
import argparse, asyncio, glob, json, os, sys
import edge_tts

MALE, FEMALE = "ar-JO-TaimNeural", "ar-JO-SanaNeural"
RATES = {"": "+0%", "_slow": "-30%"}


def collect(root):
    entries, problems = [], []
    for path in sorted(glob.glob(os.path.join(root, "content", "*.json"))):
        data = json.load(open(path, encoding="utf-8"))
        for lesson in data.get("lessons", []):
            for it in lesson.get("items", []):
                female = it.get("speaker") == "f" or it.get("gender") == "f"
                entries.append((it, FEMALE if female else MALE, os.path.basename(path)))
            for ln in (lesson.get("dialogue") or {}).get("lines", []):
                entries.append((ln, FEMALE if ln.get("voice") == "f" else MALE, os.path.basename(path)))
    seen, out = set(), []
    for e, voice, src in entries:
        i = e.get("id")
        if not i:
            problems.append(f"{src}: élément sans id ({e.get('ar')})"); continue
        if i in seen:
            problems.append(f"{src}: id en double {i}"); continue
        seen.add(i)
        if not e.get("ar_tts"):
            problems.append(f"{src}: {i} sans ar_tts"); continue
        out.append({"id": i, "text": e["ar_tts"], "voice": voice, "src": src})
    return out, problems


async def synth(text, voice, rate, dest, proxy=None, tries=3):
    for n in range(tries):
        try:
            await edge_tts.Communicate(text, voice, rate=rate, proxy=proxy).save(dest + ".part")
            if os.path.getsize(dest + ".part") < 500:
                raise RuntimeError("fichier vide ou trop petit")
            os.replace(dest + ".part", dest)
            return None
        except Exception as ex:
            err = f"{type(ex).__name__}: {ex}"
            await asyncio.sleep(2 * (n + 1))
    if os.path.exists(dest + ".part"):
        os.remove(dest + ".part")
    return err


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--root", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    ap.add_argument("--proxy", default=None, help="proxy HTTP(S) optionnel")
    a = ap.parse_args()
    outdir = os.path.join(a.root, "assets", "audio")
    os.makedirs(outdir, exist_ok=True)
    entries, failures = collect(a.root)
    sem = asyncio.Semaphore(4)
    made = skipped = 0

    async def job(e, suffix, rate):
        nonlocal made, skipped
        dest = os.path.join(outdir, f"{e['id']}{suffix}.mp3")
        if os.path.exists(dest) and not a.force:
            skipped += 1; return
        async with sem:
            err = await synth(e["text"], e["voice"], rate, dest, a.proxy)
        if err:
            failures.append(f"{e['src']}: {e['id']}{suffix} ({e['text']}) -> {err}")
        else:
            made += 1

    await asyncio.gather(*(job(e, s, r) for e in entries for s, r in RATES.items()))
    manifest = {e["id"]: {"voice": e["voice"], "ar_tts": e["text"],
                          "normal": f"{e['id']}.mp3", "slow": f"{e['id']}_slow.mp3"} for e in entries}
    json.dump(manifest, open(os.path.join(outdir, "manifest.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(f"{len(entries)} éléments, {made} fichiers générés, {skipped} déjà présents, {len(failures)} échecs/problèmes")
    for f in failures:
        print("  ÉCHEC", f)
    return 1 if failures else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
