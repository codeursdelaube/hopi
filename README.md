# 🐰 Hopi — L'anglais de ton métier, comme un jeu

Apprends le vocabulaire anglais de ta filière en quelques minutes par jour : XP, séries quotidiennes, niveaux et un lapin pour t'encourager.

🔗 **Démo en ligne : [hopigame.vercel.app](https://hopigame.vercel.app)**

---

## ✨ Fonctionnalités

- **Vocabulaire de ton métier** : deploy, merge, endpoint, firewall… les mots que tu croises vraiment au travail
- **5 minutes par jour** : exercices courts et animés
- **Gamification** : XP, séries quotidiennes (streaks), niveaux
- **Hopi, la mascotte** : un lapin aux différentes humeurs qui t'encourage
- **Explications en français** : chaque mot et chaque réponse peut être expliqué en français
- **Répétition espacée** : les mots ratés reviennent au bon moment pour ancrer la mémoire
- **Mobile first** : pensé pour le téléphone, installable (PWA)

## 🎓 Filières disponibles

| Filière | Statut |
|---|---|
| Informatique | ✅ Disponible |
| Droit | ✅ Disponible |
| Communication | ✅ Disponible |
| Compta / Gestion | ✅ Disponible |
| Économie | ✅ Disponible |

## 🛠️ Stack technique

- **Framework** : Next.js (App Router)
- **Langage** : TypeScript <!-- À ADAPTER -->
- **Style** : Tailwind CSS <!-- À ADAPTER -->
- **Base de données / Auth** : Supabase <!-- À ADAPTER -->
- **Déploiement** : Vercel

## 🚀 Installation

```bash
# 1. Cloner le dépôt
git clone https://github.com/adokoueric117-a11y/hopigame.git
cd hopigame

# 2. Installer les dépendances
npm install

# 3. Configurer les variables d'environnement
cp .env.example .env.local

# 4. Lancer en développement
npm run dev
```

L'application sera disponible sur [http://localhost:3000](http://localhost:3000).

## 🔐 Variables d'environnement

<!-- À ADAPTER selon ton projet -->

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

## 📁 Structure du projet

<!-- À ADAPTER -->

```
hopigame/
├── app/            # Pages et routes (App Router)
├── components/     # Composants UI
├── lib/            # Utilitaires et logique métier
├── public/         # Assets statiques
└── ...
```

## 🗺️ Roadmap

- [ ] Nouvelles filières
- [ ] Classements entre amis
- [ ] Mode hors ligne

## 🤝 Contribuer

Les contributions sont les bienvenues !

1. Fork le projet
2. Crée ta branche : `git checkout -b feature/ma-fonctionnalite`
3. Commit : `git commit -m "feat: ma fonctionnalité"`
4. Push : `git push origin feature/ma-fonctionnalite`
5. Ouvre une Pull Request

## 📄 Licence

Distribué sous licence MIT. Voir le fichier `LICENSE`.

## 👤 Auteur

**Éric K. Adokou** — [@adokouericsmiley](https://github.com/adokouericsmiley)

*Gratuit · Pensé pour le mobile · Fait avec ❤️ au Togo 🇹🇬*
