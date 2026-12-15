# DINO//RUSH

Runner 3D construit avec Next.js App Router, TypeScript, Tailwind CSS et React Three Fiber. Les comptes et le classement sont fournis par Supabase ; le mode invité conserve son meilleur score dans le navigateur.

## Lancer en local

1. Installez Node.js 20 ou plus récent.
2. Installez les paquets : `npm install`.
3. Copiez `.env.example` vers `.env.local` et renseignez l’URL et la clé anon de votre projet Supabase. L’application fonctionne aussi sans ces variables en mode invité.
4. Dans l’éditeur SQL Supabase, exécutez le contenu de `supabase/schema.sql`.
5. Lancez `npm run dev`, puis ouvrez [http://localhost:3000](http://localhost:3000).

## Publier sur GitHub et Vercel

1. Créez un dépôt GitHub et poussez-y le projet (`git add .`, `git commit -m "Create Dino Rush game"`, puis `git push`).
2. Sur [vercel.com/new](https://vercel.com/new), importez ce dépôt. Vercel détecte Next.js et utilise `npm run build`.
3. Dans les paramètres du projet Vercel, ajoutez `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` depuis **Supabase → Project Settings → API**.
4. Redéployez le projet. Vercel publie une URL HTTPS ; le mode invité fonctionne aussi si Supabase n’est pas encore configuré.

## Notes

- Authentification par email/mot de passe et pseudo en métadonnée de compte ; configurez la confirmation d’adresse email dans Supabase selon vos besoins.
- Les scores de comptes sont enregistrés dans `scores`. RLS autorise la lecture publique du classement et l’insertion uniquement par le propriétaire du score.
- Contrôles : Espace, Flèche haut ou clic pour sauter ; Flèche bas pour esquiver les ptérodactyles. Le double saut se débloque au niveau 3. Le son synthétique peut être désactivé dans l’interface.
