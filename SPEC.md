# Cahier des charges — appli d'arabe parlé (palestinien, Israël)

> Document de référence pour Claude Code. Tout ce qui concerne le produit, la pédagogie et la technique est ici.
> Le contenu des leçons est dans `content/`.

---

## 1. Le produit en une phrase

Une appli type Duolingo, pour **un seul utilisateur** (Jonas), qui enseigne l'**arabe palestinien parlé tel que le parlent les Arabes d'Israël**, en partant de zéro, avec l'**écriture arabe + une translittération en lettres hébraïques** (l'utilisateur lit l'hébreu couramment) et **l'audio de chaque phrase**.

- Langue de l'interface : **français**.
- Utilisateur : francophone, lit et parle l'hébreu, débutant complet en arabe.
- Appareil : **iPhone**. Pas de Mac.
- Séances : **10 à 15 minutes**.

---

## 2. Choix techniques

| Sujet | Choix | Pourquoi |
|---|---|---|
| Framework | **Expo (React Native) + expo-router**, TypeScript | Un seul code pour le web aujourd'hui et une vraie appli iOS plus tard |
| Distribution v1 | **Export web** (`npx expo export -p web`) hébergé **gratuitement sur GitHub Pages**, installable sur l'écran d'accueil (PWA : manifest + icônes + mode hors ligne) | Gratuit et permanent sur iPhone, sans compte Apple Developer |
| Tests sur le tel | Expo Go (gratuit) pendant le développement | |
| Plus tard (optionnel) | Build iOS natif via EAS, si l'utilisateur prend un compte Apple Developer (99 $/an) | Ne rien coder qui bloque ça |
| Stockage | AsyncStorage (fonctionne en web via localStorage) + **bouton export/import de la progression en JSON** | Pas de backend en v1 |
| Audio | **Fichiers MP3 pré-générés**, embarqués dans l'appli (`assets/audio/`) | Hors ligne, gratuit, son constant |
| Polices | Noto Naskh Arabic (arabe), Rubik ou Noto Sans Hebrew (hébreu), Inter (français) | Lisibilité de l'arabe et des points-voyelles hébraïques |

**Ne pas utiliser** les services payants d'EAS (hosting, update…) : GitHub Pages suffit pour la v1.

---

## 3. Génération de l'audio

- Outil : **edge-tts** (Python, open source, gratuit) : `pip install edge-tts`.
- Voix : **`ar-JO-TaimNeural`** (homme) et **`ar-JO-SanaNeural`** (femme). Le jordanien est le dialecte le plus proche du palestinien, et ces voix lisent correctement du texte dialectal.
  - Vérifier d'abord que les noms de voix existent : `edge-tts --list-voices | grep ar-JO`.
- Règle des voix :
  - Phrase avec `"speaker": "f"`, ou forme féminine (`"gender": "f"`, quand on parle à une femme) → Sana.
  - Sinon → Taim.
  - Dans les dialogues, chaque personnage garde sa voix.
- Texte envoyé à la voix : le champ **`ar_tts`** (arabe avec voyelles ajoutées pour guider la prononciation), jamais `ar`.
- Générer **deux vitesses** : normale (`--rate=+0%`) et lente (`--rate=-30%`). Fichiers : `assets/audio/{id}.mp3` et `assets/audio/{id}_slow.mp3`.
- Écrire un script `scripts/generate_audio.py`. Il lit tous les fichiers `content/*.json` et ne régénère que les fichiers absents (option `--force` pour tout refaire).
- **Contrôle qualité obligatoire :** après la génération, écouter un échantillon (au moins 10 phrases, dont « كيفك » et « مش فاهم »). Si une prononciation est clairement standard au lieu du dialecte, corriger le champ `ar_tts` (ajouter/retirer des voyelles) et régénérer. Noter les problèmes restants dans `content/AUDIO_ISSUES.md`.
- Plan B, si edge-tts ne marche plus : synthèse vocale du système (`expo-speech`, langue `ar`) en secours, avec un petit avertissement « voix de secours ».

---

## 4. La méthode pédagogique (à respecter dans toute l'appli)

1. **Des blocs, pas des mots isolés.** On apprend « שוּ אִסְמַכּ? » (comment tu t'appelles ?) en entier, puis on le décortique (mot à mot). Les mots isolés n'arrivent que comme pièces d'une phrase.
2. **Rappel actif + révision espacée.** L'utilisateur doit **produire** la réponse (dans sa tête ou à voix haute) avant de la voir, puis il se note. Les révisions sont planifiées (voir § 7).
3. **Input → output → feedback** dans chaque leçon : écouter et comprendre, puis produire, puis correction.
4. **La grammaire en petites doses**, au moment où elle apparaît dans les phrases (cartes « 💡 Note »), jamais en leçon théorique séparée.
5. **Le pont avec l'hébreu.** Les racines communes (בית/بيت, אני/أنا, שכן/ساكن…) sont affichées sur la carte de découverte. C'est un levier de mémorisation énorme : le mettre en valeur.
6. **Masculin/féminin dès le début.** En arabe comme en hébreu, on ne dit pas pareil à un homme et à une femme (כִּיפַכּ / כִּיפִכּ). Exercices dédiés.
7. **L'oral en priorité.** Le but est de **parler** avec des gens. Chaque leçon finit par du shadowing (écouter → répéter à voix haute).

---

## 5. Structure du contenu

- **Unité** = un thème (ex. « Salutations »). Elle contient 3 leçons.
- **Leçon** = 6 à 10 éléments nouveaux + 1 dialogue + 1 note de grammaire. Elle dure **10 à 15 minutes** avec ses exercices.
- **Élément** (`item`) = une phrase ou un bloc. Voir le schéma au § 9.
- **Module alphabet** à part (`content/alphabet.json`). Il est accessible à tout moment, et l'appli suggère « Alphabet : groupe X » après certaines leçons (champ `suggest_alphabet_group`).

Contenu fourni : **unités 1 et 2** (`content/unit1.json`, `content/unit2.json`) + **3 groupes de lettres**. Les unités 3 à 10 seront écrites plus tard, avec **exactement le même format**.

---

## 6. Déroulé d'une séance (10-15 min)

```
1. Échauffement : révisions dues (max 5 min, max 15 cartes)  ← sauté s'il n'y a rien à revoir
2. Leçon du jour
   a. Découverte : chaque nouvel élément, une carte à la fois
   b. Exercices générés + exercices écrits à la main (environ 20-30 au total)
   c. Note de grammaire (carte 💡, placée après le 1er exercice qui l'utilise)
   d. Dialogue : écoute complète, puis « joue le rôle de B »
   e. Shadowing de fin : 3-5 phrases clés
3. Bilan : XP gagnés, série de jours, éléments à revoir demain
```

L'utilisateur peut quitter à tout moment : la progression de la leçon est sauvegardée et reprend là où elle s'est arrêtée.

---

## 7. Les types d'exercices

Tous les exercices **jouent l'audio automatiquement** quand l'arabe est affiché (désactivable dans les réglages), et ont un bouton 🔊 + un bouton 🐢 (lent).

| Code | Nom | Ce qui se passe | Généré auto ? |
|---|---|---|---|
| `intro` | Découverte | Arabe + hébreu (+ latin si activé), audio, sens en français, mot à mot, lien hébreu, note. Bouton « Suivant ». | Oui, 1 par élément nouveau |
| `listen_choose` | Écoute et choisis | Audio seul (texte caché) → choisir le sens français parmi 4 | Oui |
| `read_choose` | Lis et choisis | Arabe + hébreu affichés → choisir le sens parmi 4 | Oui |
| `fr_to_ar_choose` | Traduis (choix) | Phrase française → choisir la bonne version arabe parmi 4 | Oui |
| `recall` | Rappel actif | Phrase française → l'utilisateur la dit dans sa tête ou à voix haute → « Voir la réponse » → audio → il se note : ❌ Raté / 😐 Difficile / ✅ Bon / ⚡ Facile | Oui |
| `build` | Construis la phrase | Sens français → remettre les tuiles (mots arabes + translittération sous chaque tuile) dans l'ordre. Ordre RTL. | Depuis `exercises.build` |
| `gender_switch` | Homme ↔ Femme | « Dis-le à une femme : כִּיפַכּ? » → choisir la forme féminine | Oui, pour les éléments qui ont `pair` |
| `dialogue_fill` | Complète le dialogue | Dialogue affiché, une réplique masquée → choisir parmi 3 | Depuis `dialogue` |
| `role_play` | Joue le rôle | L'appli dit les répliques de A, l'utilisateur dit celles de B à voix haute puis révèle | Depuis `dialogue` |
| `shadowing` | Répète après moi | Audio → pause de la durée de la phrase × 1,5 → réécoute. 3 fois de suite, d'abord lent puis normal. | Depuis `shadowing` |

### Règles de génération
- **Les distracteurs** viennent des éléments de la même leçon, puis des leçons précédentes. Jamais 2 réponses identiques en français.
- **L'ordre dans une leçon** : intro de l'élément 1-2 → exercices dessus → intro élément 3-4 → exercices → … (pas tous les intros d'un coup).
- **La difficulté monte** : `read_choose` → `listen_choose` → `fr_to_ar_choose` → `build` → `recall`.
- Chaque élément nouveau est vu **au moins 3 fois** dans la leçon, dont au moins 1 `recall`.
- **Une erreur** : on montre la bonne réponse + l'audio, et l'exercice revient plus tard dans la même leçon. Aucune pénalité, pas de « vies ».
- **La translittération hébraïque** est visible partout par défaut. Réglage : `Toujours` / `Seulement après avoir répondu` / `Jamais`. Même chose pour l'écriture arabe et le latin (latin désactivé par défaut).

### L'oral (micro)
- **v1 : pas de reconnaissance vocale automatique.** Les outils actuels comprennent mal le dialecte et donneraient de fausses corrections. Le shadowing, le `recall` et le `role_play` à voix haute font le travail.
- **Optionnel, nice-to-have :** un bouton « 🎙️ M'enregistrer » dans le shadowing, pour réécouter sa propre voix juste après celle du modèle (comparaison à l'oreille). Rien n'est envoyé nulle part.

---

## 8. Révision espacée (SRS)

Chaque élément appris a une **carte SRS**. On utilise un algorithme **SM-2 simplifié** :

```
état d'une carte : { id, interval_days, ease (départ 2.5), due_date, reps, lapses }

note de l'utilisateur (dans recall) ou note déduite (autres exercices) :
  ❌ Raté      → reps = 0, interval = 0 (revoir aujourd'hui même), ease -= 0.2 (min 1.3), lapses += 1
  😐 Difficile → interval = max(1, interval × 1.2), ease -= 0.15
  ✅ Bon       → interval = 1 si reps == 0 ; 3 si reps == 1 ; sinon interval × ease
  ⚡ Facile    → comme Bon × 1.3, ease += 0.15

notes déduites des QCM : bonne réponse du 1er coup = Bon ; erreur = Raté.
due_date = aujourd'hui + interval (en date locale, pas en UTC).
```

- La séance de révision mélange les types d'exercices : `listen_choose`, `fr_to_ar_choose`, `recall`, `gender_switch`. Elle ne fait pas que des QCM.
- Maximum 15 cartes par séance d'échauffement. Les plus en retard passent d'abord.
- Les lettres de l'alphabet ont aussi leurs cartes SRS (exercices : reconnaître la lettre, retrouver le son, identifier la forme dans un mot).

---

## 9. Schéma des fichiers de contenu

```jsonc
{
  "unit": 1,
  "title_fr": "Salutations",
  "title_ar": "...",
  "lessons": [
    {
      "id": "u1l1",
      "title_fr": "...",
      "goal_fr": "Ce que tu sauras dire à la fin",
      "items": [
        {
          "id": "u1l1_01",           // unique, sert de nom au fichier audio
          "ar": "كيفك؟",              // écriture arabe telle qu'affichée
          "ar_tts": "كِيفَك؟",          // texte envoyé à la voix (voyelles ajoutées)
          "he": "כִּיפַכּ?",            // translittération hébraïque (convention § 10)
          "lat": "kīfak?",            // translittération latine (désactivée par défaut)
          "fr": "Comment tu vas ? (à un homme)",
          "literal_fr": "comment-toi",   // mot à mot, optionnel
          "gender": "m",             // m = on parle à un homme, f = à une femme, null = neutre
          "speaker": null,           // "m" | "f" | null : qui parle (pour la voix)
          "pair": "u1l1_02",         // id de la forme de l'autre genre (optionnel)
          "hebrew_link": "...",      // lien avec l'hébreu (optionnel)
          "note_fr": "...",          // remarque d'usage (optionnel)
          "tokens": [ {"ar":"...", "he":"...", "fr":"..."} ]   // découpage mot à mot, pour build et l'affichage
        }
      ],
      "grammar_note": { "title_fr": "...", "body_fr": "... (markdown simple)", "after_item": "u1l1_03" },
      "dialogue": { "title_fr": "...", "lines": [ {"id":"...", "speaker":"A", "voice":"m", "ar":"...", "ar_tts":"...", "he":"...", "lat":"...", "fr":"..."} ] },
      "exercises": {
        "build": [ {
          "fr": "...",
          "answer_tokens": ["...", "..."],
          "answer_he": "...",        // optionnel : translittération attendue de la phrase entière, un mot par tuile (séparés par des espaces) ; prioritaire sur les tokens (même ar, prononciation différente)
          "extra_tokens": ["..."]
        } ]
      },
      "shadowing": ["u1l1_01", "..."],
      "suggest_alphabet_group": 1
    }
  ]
}
```

Les tokens de `build` font référence aux formes arabes. L'appli retrouve leur translittération dans les `tokens` des éléments de la leçon.

**Cas particulier important : même écriture arabe, prononciation différente.** Par exemple كيفك؟ s'écrit pareil pour un homme (כִּיפַכּ) et pour une femme (כִּיפִכּ) : seule la voyelle non écrite change.
- Dans les QCM, deux options ne doivent jamais être identiques **à la fois** en `ar` et en `he`. Quand l'arabe est identique, l'option se distingue par son `he` (toujours afficher la translittération dans ce cas, même si le réglage la masque).
- Dans `build`, quand `answer_he` est présent, c'est lui qui donne la translittération attendue des tuiles (prioritaire sur les `tokens`).
- Les ids `u1l1_03` / `u1l1_04` ont le même `ar` mais un `ar_tts` différent : l'audio est bien différent.

---

## 10. Convention de translittération hébraïque

C'est la convention des cours israéliens de ערבית מדוברת : on écrit **comme on prononce** dans le dialecte, avec des points-voyelles (ניקוד) quand ça aide.

| Arabe | Hébreu | Son |
|---|---|---|
| ا / ء | א | a / coup de glotte |
| ب | בּ | b |
| ت | ת | t |
| ث | ת' | th (souvent prononcé t ou s en dialecte) |
| ج | ג' | dj (comme ג'ירפה) |
| ح | ח | h guttural profond (le ח « oriental », pas le ח israélien moderne) |
| خ | ח' | kh (le ח/כ israélien moderne) |
| د | ד | d |
| ذ | ד' | dh (souvent prononcé d ou z) |
| ر | ר | r roulé |
| ز | ז | z |
| س | ס | s |
| ش | ש | ch |
| ص | צ | s emphatique (ce n'est **pas** le ts de צ !) |
| ض | צ' | d emphatique |
| ط | ט | t emphatique |
| ظ | ט' | z emphatique |
| ع | ע | ʿayin guttural (le vrai ע « oriental ») |
| غ | ע' | r grasseyé (comme le r français) |
| ف | פ | f |
| ق | ק | **prononcé en général comme un coup de glotte (א) en ville** (Nazareth, Haïfa, Jaffa, Jérusalem) ; k dans certains villages ; q chez les Druzes |
| ك | כּ | k |
| ل | ל | l |
| م | מ | m |
| ن | נ | n |
| ه | ה | h |
| و | ו | w / u / o |
| ي | י | y / i / e |
| ة | ה / ֶה | -a / -e en fin de mot |

À afficher dans l'appli : un écran « Guide de prononciation » avec ce tableau, accessible depuis les réglages, avec l'audio de chaque son.

**Avertissement à garder en tête :** ص ≠ צ israélien (ts). L'appli doit le rappeler la première fois que ces lettres apparaissent.

---

## 11. Gamification (légère, motivante, jamais punitive)

- **XP** : 10 par exercice réussi du 1er coup, 5 si réussi au 2e coup, +20 par leçon terminée, +10 par séance de révision terminée.
- **Série de jours** (🔥) : un jour compte si au moins 1 leçon ou 1 révision est terminée. 1 « joker » par semaine pour sauver la série.
- **Objectif du jour** réglable (par défaut 1 leçon ou 15 min).
- **Pas de vies, pas de cœurs**, aucune punition pour les erreurs.
- **Écran Progression** : unités/leçons terminées, nombre d'éléments maîtrisés (interval ≥ 21 jours), calendrier de la série.
- **Rappel quotidien** : en web, non fiable sur iOS, donc pas en v1. À prévoir pour la version native (expo-notifications).

---

## 12. Écrans

1. **Accueil** : série 🔥, XP du jour, gros bouton « Commencer la séance » (révisions + prochaine leçon), puis la carte des unités (chemin vertical façon Duolingo, leçons débloquées l'une après l'autre ; toutes visibles mais celles d'après sont grisées, avec option « débloquer quand même »).
2. **Séance / Exercice** : barre de progression en haut, exercice au centre, bouton Vérifier/Continuer en bas (zone du pouce). Retour visuel vert/rouge + son discret.
3. **Bilan de séance.**
4. **Alphabet** : grille des lettres par groupe, détail d'une lettre (4 formes, son, mots exemples), exercices.
5. **Lexique** : tous les éléments appris, recherche (français / arabe / hébreu), audio, état SRS.
6. **Réglages** : affichage arabe/hébreu/latin, lecture auto de l'audio, vitesse, objectif du jour, guide de prononciation, export/import de la progression, réinitialiser.

### Design
- Mobile d'abord (iPhone, de 375 à 430 px de large), boutons d'au moins 44 px, une main.
- Thème clair + sombre (suit le système).
- Palette chaleureuse inspirée du Levant : vert olive, crème, une couleur d'accent (corail ou terracotta). Rester sobre.
- L'arabe est **grand** (28-36 px pour la phrase principale), l'hébreu juste en dessous (18-22 px), le français plus petit.
- Gérer correctement le **RTL** : l'arabe et l'hébreu sont alignés à droite et l'interface française à gauche. Les tuiles de `build` se placent de droite à gauche.

---

## 13. Ordre de travail conseillé pour Claude Code

1. Créer le projet Expo (TypeScript, expo-router), le chargeur de contenu et la validation des JSON (refuser un id en double ou une `pair` cassée).
2. Écrire le script audio, générer les MP3 et faire le contrôle qualité (§ 3).
3. Construire les écrans Leçon + la génération d'exercices + les cartes intro.
4. SRS + séance de révision.
5. Accueil, progression, XP, série.
6. Alphabet.
7. Réglages, lexique, export/import.
8. Export web + PWA (manifest, icônes, hors ligne) + déploiement sur GitHub Pages. Expliquer à l'utilisateur comment l'ajouter à l'écran d'accueil de l'iPhone (Safari → Partager → « Sur l'écran d'accueil »).
9. Tester sur iPhone (Expo Go en développement, puis la version web installée).

**À chaque étape, montrer le résultat à l'utilisateur avant de passer à la suite.**

---

## 14. Limites connues (à dire honnêtement à l'utilisateur)

- Le contenu a été écrit par une IA. Il est soigné, mais **il faut le faire relire par un locuteur natif** si possible. Les éléments ont un champ optionnel `"verified": true` à ajouter après relecture.
- Les voix jordaniennes sont proches du palestinien, mais ce ne sont pas des voix palestiniennes. Pour l'accent exact, il faut compléter avec de vraies vidéos ou conversations.
- La prononciation du ق varie selon les régions (voir § 10).
