# Appli d'arabe parlé : dossier de départ pour Claude Code

## Contenu du dossier

| Fichier | Ce qu'il contient |
|---|---|
| `README.md` | Ce fichier + le message à coller dans Claude Code |
| `SPEC.md` | Le cahier des charges complet : produit, méthode, exercices, révision espacée, audio, écrans, technique |
| `content/unit1.json` | Unité 1 « Salutations » : 3 leçons, 30 éléments, dialogues, grammaire |
| `content/unit2.json` | Unité 2 « Se présenter » : 3 leçons, 28 éléments, dialogues, grammaire |
| `content/alphabet.json` | Module alphabet : 3 premiers groupes de lettres (12 lettres) |
| `scripts/validate_content.py` | Vérifie les fichiers de contenu (ids uniques, paires m/f, tokens…) |

## Comment démarrer

1. Mets ce dossier quelque part sur ton ordi (par exemple `~/Projets/appli-arabe`).
2. Ouvre un terminal dans ce dossier et lance `claude`.
3. Colle le message ci-dessous.

---

### Message à coller dans Claude Code

```
Salut ! Je veux construire une appli d'apprentissage de l'arabe palestinien parlé (type Duolingo) pour mon iPhone.

Tout est déjà préparé dans ce dossier :
- SPEC.md : le cahier des charges complet (lis-le en entier avant de commencer)
- content/ : le contenu des 2 premières unités + l'alphabet, au format décrit dans SPEC.md § 9

Ce que je veux :
- Expo + expo-router en TypeScript, exporté en web app (PWA) et hébergé gratuitement sur GitHub Pages, pour que je l'installe sur l'écran d'accueil de mon iPhone. J'ai un iPhone et pas de Mac, et je ne veux rien payer pour l'instant.
- L'audio pré-généré avec edge-tts et les voix jordaniennes (SPEC.md § 3), avec un contrôle qualité.
- Suis l'ordre de travail de SPEC.md § 13, et montre-moi le résultat à chaque étape avant de passer à la suite.

Commence par lancer `python3 scripts/validate_content.py`, lis SPEC.md, puis propose-moi ton plan en 5-10 lignes avant de coder.
```

---

## Pour plus tard

- **Unités 3 à 10** : on les écrira avec Claude (dans le chat), au même format, puis on les ajoutera dans `content/`. L'appli doit les charger sans changer de code.
- **Relecture** : si tu connais un arabophone, fais-lui écouter les premières leçons. Ajoute ensuite `"verified": true` aux éléments validés.
- **Vraie appli iOS** : le même code pourra être compilé en appli native le jour où tu prends un compte Apple Developer (99 $/an).
