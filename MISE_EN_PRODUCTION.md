# Mise en production

## À remplir : `factureApp/lib/site.ts`
Raison sociale, forme juridique, adresse, téléphone, RCCM, IFU, directeur de la publication, hébergeur de l'API,
e-mail de contact. Les champs vides s'affichent « à compléter » sur le site. Sur la page Conditions, rédigez aussi
la règle de **remboursement**. Les textes légaux sont des modèles : faites-les relire par un juriste, et vérifiez
les formalités auprès de l'APDP avant d'ouvrir le service.

## Avant le déploiement
1. **Sauvegardez la base MySQL.** Deux migrations modifient les données :
   - les numéros de facture en double sont renommés (suffixe `-id`) ;
   - les comptes encore en `Admin@123` ou `SuperAdmin@123` perdent leur mot de passe.
2. **Configurez l'e-mail (SMTP)** et testez-le : les comptes ci-dessus se récupèrent par « Mot de passe oublié », et les invitations partent par e-mail.
3. Variables du backend : `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `FRONTEND_URL` (adresse du site), `FEDAPAY_SECRET_KEY`, `FEDAPAY_ENV=live`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` (12 caractères minimum).
4. Variables du frontend : `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_FEDAPAY_PUBLIC_KEY`, `NEXT_PUBLIC_SITE_URL`.
5. Déployez le backend et le frontend **en même temps** (inscription et stock ont changé).

## Backend sur Render
- Créez le service depuis le Blueprint `factureapi/render.yaml`. Renseignez `APP_URL`, `FRONTEND_URL` (origine du site, sans chemin), les variables `DB_*` et les secrets de messagerie/paiement dans Render.
- Le Blueprint configure le port HTTP attendu par Render (`10000`) et génère `APP_KEY`. `SUPER_ADMIN_PASSWORD` doit faire au moins 12 caractères pour que le seeder crée le compte.
- Le backend utilise une base MySQL externe ; Render ne la crée pas dans ce Blueprint. Les fichiers stockés sous `/tmp` (dont les logos) ne persistent pas après un redéploiement : prévoyez un disque persistant ou un stockage objet avant la production.

## À essayer sur un environnement de test
- **e-MECeF** : la vérification du certificat TLS est réactivée. Normalisez une facture et un avoir.
- **FedaPay** : un abonnement complet. Seuls les paiements de moins d'une heure sont acceptés.
- **Ticket** : impression réelle avec QZ Tray et votre imprimante.
- **Douchette et caméra** sur la page Caisse.

## Stock existant
Le stock déjà saisi n'a ni lot ni date de péremption. Pour une pharmacie, faites un inventaire :
sortez les quantités, puis ressaisissez-les avec lot et péremption, et cochez
« Suivre les lots » sur les produits concernés.

## Limites connues
- Avec le Dockerfile actuel, les fichiers envoyés (logos) sont dans `/tmp` et **disparaissent au redéploiement**. Montez un disque persistant ou un stockage S3.
- Pas de mode hors ligne : la caisse exige Internet.
- Pas d'inventaire, de fournisseurs, de commandes, de clôture de caisse, de vente à crédit avec acomptes,
  ni de tiers payant ou de registre d'ordonnances.
- Un avoir (retour client) n'est possible que sur une facture normalisée. Sinon, annulez la facture.
- La Caisse et le stock sont réservés au plan Business.
- L'adresse `facturapro.com` est la valeur par défaut : changez `contactEmail` dans `lib/site.ts` et définissez `NEXT_PUBLIC_SITE_URL`.
