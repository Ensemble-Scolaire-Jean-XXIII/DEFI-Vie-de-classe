# Sécurité — DEFI Vie de classe

État des protections dans le **backend**, limites assumées et
recommandations. À maintenir à jour avec le code.

## En place

### Authentification

| Mesure | Détail |
| --- | --- |
| Mots de passe | `bcrypt` (comparaison à chaque connexion), jamais stockés en clair |
| Session | JWT HS256, secret `JWT_SECRET` injecté via `.env` (jamais versionné) |
| Algorithme | `jwt.verify(..., { algorithms: ["HS256"] })` : pas de confusion d'algorithme (`none`, RS↔HS) |
| Expiration | 24 h (`expiresIn: "24h"`) |
| Rôle | `requireRole` **relit le rôle en base** à chaque requête : un token signé avant une rétrogradation ne conserve pas ses anciens privilèges |
| Erreurs | 401 générique sur token invalide, 403 sur rôle refusé |

### Enveloppe

- `x-powered-by` désactivé.
- Requêtes SQL préparées (paramètres `mysql2`, aucune concaténation de valeurs).

## Limites assumées / à traiter

| Sujet | État | Action recommandée |
| --- | --- | --- |
| CORS | `app.use(cors())` sans restriction (toutes origines acceptées) | restreindre à l'origine du front (`FRONTEND_URL`) |
| Rate limiting | aucun limiteur sur `/login` et les routes sensibles | ajouter un limiteur par IP + e-mail |
| Révocation | un JWT reste valide jusqu'à son expiration ; la rotation du secret déconnecte tout le monde | accepter (durée 24 h) ou introduire une liste de révocation |
| Stockage du token côté client | non audité ici | préférer un cookie `httpOnly` (le `localStorage` est lisible par tout XSS) |

## Vérification recommandée

- `JWT_SECRET` : **64+ caractères aléatoires**
  (`node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`),
  jamais dans `.env.example`.
