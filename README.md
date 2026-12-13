# Arabe parlé : version 1 (en cours)

Appli type Duolingo pour l'arabe palestinien parlé. Expo SDK 58 + expo-router, TypeScript, exportée en web (PWA).
Cahier des charges : `SPEC.md`. Contenu : `content/`.

## Lancer

```bash
npm install
npm run web          # régénère l'index du contenu puis ouvre l'appli dans le navigateur
npm run export:web   # build statique dans dist/
npx tsc --noEmit     # vérification des types
python3 scripts/validate_content.py   # validation complète du contenu
```

## Audio (SPEC § 3)

```bash
pip install edge-tts
python scripts/generate_audio.py     # crée assets/audio/{id}.mp3 et {id}_slow.mp3
npm run content                      # l'appli détecte les nouveaux fichiers
```
Tant que les MP3 n'existent pas, l'appli utilise la voix du téléphone (avertissement « voix de secours »).

## Ajouter une unité

Déposer `content/unitN.json` (même format), puis `npm run content`. Aucun code à changer.
Le script `scripts/gen-index.mjs` refuse un id en double ou une `pair` cassée ; l'appli fait la même vérification au démarrage.

## Où est quoi

| Dossier | Rôle |
|---|---|
| `src/app/` | Écrans : accueil, leçon, révision, bilan |
| `src/components/exercises.tsx` | Les 10 types d'exercices |
| `src/components/Session.tsx` | Déroulé d'une séance (progression, erreurs qui reviennent, XP) |
| `src/lib/exercises.ts` | Génération des exercices d'une leçon / d'une révision |
| `src/lib/srs.ts` | SM-2 simplifié, dates locales |
| `src/lib/audio.ts` | MP3 ou voix de secours |
| `src/state/progress.tsx` | Progression (AsyncStorage), série, XP, réglages |

## État (13/12/2026)

Fait : étapes 1 à 5 du § 13 (audio : 176 MP3 générés, contrôle à l'oreille pas encore fait).
À faire : écoute de contrôle (content/AUDIO_ISSUES.md), alphabet (6), réglages/lexique/export (7), PWA + GitHub Pages (8), test iPhone (9).
