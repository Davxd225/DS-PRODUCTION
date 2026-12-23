# DS PRODUCTION

Application indépendante : catalogue, profil client, administration, gestion des articles, promotions et paramètres de la boutique.

## Données de la boutique

L’API utilise MongoDB pour enregistrer les articles, les promotions et les réglages de la boutique. Les textes de la bannière d’accueil (`section.store-hero`), les coordonnées WhatsApp, les réseaux sociaux et les horaires sont regroupés dans les réglages de la boutique et modifiables depuis **Administration → Réglages**. Le document de réglages est créé lors du premier enregistrement ; il n’est pas nécessaire de créer les collections manuellement.

## Installation

Depuis `ds-production-api` et `ds-production-client`, exécuter `npm ci`.

Depuis la racine du projet, créer `ds-production-api/.env` :

```powershell
Copy-Item .\ds-production-api\.env.example .\ds-production-api\.env
```

Renseigner ensuite les identifiants d’administration et une URI MongoDB valide. L’exemple utilise MongoDB local (`127.0.0.1:27017`), qui nécessite un serveur MongoDB installé et démarré.

Si le résolveur DNS local refuse les requêtes SRV Atlas, `MONGO_DNS_SERVERS` peut être défini dans le `.env` local avec une liste séparée par des virgules (par exemple `1.1.1.1,8.8.8.8`). Laisser cette variable vide en production, sauf besoin réseau spécifique.

## Base de données DS PRODUCTION

Depuis `ds-production-api`, après avoir configuré `.env` et démarré MongoDB, initialiser explicitement la base :

```powershell
npm run db:init
```

La commande refuse de modifier une base dont le nom n’est pas `ds_production`. Elle crée les collections utilisées par l’application et leurs index, puis ajoute le document de réglages unique avec des valeurs par défaut vides. Elle ne crée aucun faux produit ni aucune fausse promotion.

| Collection MongoDB | Contenu |
| --- | --- |
| `products` | Articles du catalogue, prix FCFA, catégorie, stock et référence d’image |
| `promotions` | Réductions, catégorie ciblée, période de validité et statut |
| `storesettings` | Document unique des coordonnées WhatsApp, réseaux sociaux, adresse et horaires |

Les produits sont triés par date de création, les promotions actives sont recherchées par statut et période, et la clé des réglages est unique. Ces contraintes sont définies dans les modèles Mongoose.

Les identifiants d’administration restent dans `.env` et ne sont pas enregistrés dans MongoDB. Dans la version actuelle, le profil client et l’historique des demandes WhatsApp restent dans le stockage local du navigateur ; le site ne reçoit pas de confirmation de commande. Les images sont stockées via Cloudinary si celui-ci est configuré, ou par URL, et non comme fichiers binaires MongoDB.

Pour retrouver l’accès à une base Atlas, reconnecte-toi au compte Atlas, réinitialise le mot de passe si nécessaire, puis crée ou réinitialise un utilisateur de base de données et récupère une nouvelle URI dans **Connect**. Il faut aussi autoriser l’adresse IP de ce PC dans **Network Access**. Ce projet ne contient pas les identifiants perdus et ne peut pas les restaurer. Une base locale neuve ne contient pas les données de l’ancienne.

Pour garder DS PRODUCTION séparé d’ORTARA, utilise un nouveau nom de base dans l’URI (par exemple `ds_production`). Réutiliser le nom de l’ancienne base ferait partager les données entre les deux applications.

## Démarrage local

Dans un terminal, démarrer l’API :

```powershell
cd ds-production-api
npm run dev
```

Dans un autre terminal, démarrer l’application :

```powershell
cd ds-production-client
npm run dev
```

L’API locale écoute sur le port `5001`, utilisé par le client. Les variables Cloudinary sont facultatives ; sans elles, la gestion d’images par téléversement est désactivée.

Ne jamais publier les fichiers `.env` ou leurs valeurs. Configurer une URI MongoDB et des secrets distincts pour DS PRODUCTION.
