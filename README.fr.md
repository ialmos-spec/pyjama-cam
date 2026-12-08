<div align="center">

# PyjamaCam

**Votre avatar en direct dans Google Meet, animé par votre voix.**

PyjamaCam ajoute une caméra virtuelle à Google Meet. Sélectionnez-la à la place de votre webcam :<br />
votre avatar pixel art apparaît dans le décor de votre choix, et sa bouche bouge quand vous parlez.

<img src="docs/demo.gif" alt="Un avatar pixel art qui parle dans un appel vidéo à trois" width="720" />

### [⬇️ Télécharger PyjamaCam](https://github.com/ialmos-spec/pyjama-cam/releases/latest/download/PyjamaCam.zip)

Gratuit · Open source · Sans webcam · Aucun logiciel à installer · Rien ne quitte votre ordinateur

[English version](README.md)

</div>

---

## Fonctionnalités

- **Caméra virtuelle dans Google Meet.** Une caméra « PyjamaCam » apparaît à côté de votre webcam ; vous passez de l'une à l'autre à tout moment.
- **Bouche animée par la voix.** Les formes de bouche suivent votre voix (A, O, È…), avec une respiration et des mouvements de tête discrets.
- **Configuration guidée.** Un assistant en 4 étapes avec aperçu en direct : avatar, décor, micro, Meet.
- **Avatar à partir d'une photo.** Un prompt ChatGPT prêt à l'emploi transforme une photo de vous en avatar pixel art compatible.
- **Décors.** Salon, loft, bureau, votre propre image, une couleur unie ou un fond vert.
- **Confidentialité.** Tout fonctionne localement dans votre navigateur. Aucun compte, aucun serveur, aucun suivi.

Compatible avec **Google Chrome, Microsoft Edge, Brave, Arc** et **Firefox** (128 et plus), sur macOS, Windows et Linux.

## Installation

L'installation prend environ 2 minutes et ne se fait qu'une fois.

### Chrome, Edge, Brave, Arc

1. **Téléchargez** [PyjamaCam.zip](https://github.com/ialmos-spec/pyjama-cam/releases/latest/download/PyjamaCam.zip)
   et **décompressez-le** (double-clic). Placez le dossier **PyjamaCam** obtenu à un emplacement durable,
   par exemple dans Documents.
2. Ouvrez la page des extensions en collant cette adresse dans la barre d'adresse :
   - Chrome et Arc : `chrome://extensions`
   - Edge : `edge://extensions`
   - Brave : `brave://extensions`
3. Activez le **Mode développeur** (interrupteur en haut à droite).
4. Cliquez sur **Charger l'extension non empaquetée** et sélectionnez le dossier **PyjamaCam**.
5. L'assistant PyjamaCam s'ouvre automatiquement.

> Astuce : cliquez sur l'icône 🧩 de la barre d'outils, puis sur l'épingle à côté de PyjamaCam pour l'avoir toujours à portée de clic.

### Firefox

1. Collez `about:debugging#/runtime/this-firefox` dans la barre d'adresse.
2. Cliquez sur **Charger un module complémentaire temporaire…** et sélectionnez directement le fichier
   **PyjamaCam.zip** (inutile de le décompresser).
3. L'assistant PyjamaCam s'ouvre automatiquement.

> Firefox retire les modules temporaires à sa fermeture : répétez ces deux étapes après chaque redémarrage.

## Utilisation

Cliquez sur l'icône PyjamaCam dans la barre d'outils. L'assistant vous guide en quatre étapes :

<img src="docs/assistant-fr.png" alt="L'assistant de configuration PyjamaCam" width="820" />

1. **Avatar.** Déposez une image de vous en pixel art. Pas encore d'avatar ? Cliquez sur **Copier le prompt**,
   collez-le dans [ChatGPT](https://chatgpt.com) avec une photo de vous, puis déposez l'image générée dans PyjamaCam.
   La bouche est détectée automatiquement.
2. **Décor.** Choisissez l'arrière-plan affiché derrière votre avatar.
3. **Micro.** Activez-le et vérifiez que la bouche bouge quand vous parlez.
4. **Google Meet.** Dans Meet, ouvrez **⋮ → Paramètres → Vidéo** et sélectionnez la caméra **« PyjamaCam »**.

Pour revenir à votre webcam, sélectionnez-la au même endroit.

<img src="docs/decors.png" alt="Les trois décors intégrés : salon, loft et bureau" width="820" />

## Questions fréquentes

<details>
<summary><b>« PyjamaCam » n'apparaît pas dans la liste des caméras de Meet</b></summary>

Rechargez l'onglet Google Meet. Les onglets ouverts avant l'installation ne voient pas la nouvelle caméra.
</details>

<details>
<summary><b>Ma vraie webcam n'apparaît plus dans la liste des caméras de Meet</b></summary>

Les navigateurs (Firefox en particulier) masquent le nom de la webcam tant que le site n'a pas été autorisé à
utiliser la caméra. Sélectionnez **« Webcam de l'ordinateur »** dans la liste des caméras de Meet : le navigateur
demande l'autorisation une fois, puis votre webcam apparaît normalement.
</details>

<details>
<summary><b>La bouche bouge trop, ou pas assez</b></summary>

Ouvrez PyjamaCam, étape 3 (Micro), et ajustez la sensibilité.
</details>

<details>
<summary><b>Mon image est affichée en plein cadre, avec son fond d'origine</b></summary>

PyjamaCam retire automatiquement les fonds unis. Pour une image au fond complexe, créez votre avatar avec le
prompt ChatGPT de l'étape 1 : il produit le format attendu (de face, fond uni, bouche fermée bien visible).
</details>

<details>
<summary><b>Mon image apparaît en miroir dans Meet</b></summary>

Meet affiche votre propre vidéo en miroir ; les autres participants vous voient à l'endroit. Pour la voir
à l'endroit, activez « Afficher mon image à l'endroit dans Meet » à l'étape 4 (les participants la verront alors inversée).
</details>

<details>
<summary><b>Pourquoi le Mode développeur est-il nécessaire ?</b></summary>

PyjamaCam n'est pas encore publié sur le Chrome Web Store. Le Mode développeur permet seulement d'installer une
extension depuis un dossier local. L'intégralité du code source est disponible dans ce dépôt.
</details>

<details>
<summary><b>Comment mettre à jour PyjamaCam ?</b></summary>

Téléchargez le dernier ZIP et remplacez le contenu de votre dossier PyjamaCam. Ouvrez ensuite PyjamaCam :
sur les navigateurs Chromium, l'extension se recharge automatiquement. Rechargez ensuite l'onglet Google Meet.
</details>

<details>
<summary><b>Est-ce compatible avec Zoom, Teams ou Discord ?</b></summary>

Pas pour le moment. PyjamaCam prend actuellement en charge Google Meet dans le navigateur.
</details>

## Confidentialité

PyjamaCam fonctionne entièrement dans votre navigateur. Votre image et vos réglages sont stockés localement.
Le micro sert uniquement à mesurer le volume et le timbre de votre voix pour animer la bouche : rien n'est
enregistré, envoyé ni partagé, et l'extension ne contacte aucun serveur.
Installez PyjamaCam uniquement depuis la page [Releases](https://github.com/ialmos-spec/pyjama-cam/releases) de ce dépôt.
Voir [SECURITY.md](SECURITY.md) pour les détails et le signalement de failles.

## Contribuer

Les issues et pull requests sont les bienvenues. Voir la section [Contributing](README.md#contributing) du README anglais.

## Licence

[MIT](LICENSE)
