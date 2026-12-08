// Interface languages. English by default, French when the browser is in French.
// In index.html, elements carry data-i18n="key" (plain text) or data-i18n-html="key" (with markup).

(() => {
  const STRINGS = {
    en: {
      tagline: "Your avatar, live in Google Meet and animated by your voice. No webcam needed.",
      previewBadge: "Camera preview",
      previewHint: "Turn on the microphone in step 3 to see the mouth move.",
      previewLive: "Speak: this is exactly what participants will see in Meet.",
      stepAvatar: "Avatar", stepScene: "Scene", stepMic: "Microphone", stepMeet: "Google Meet",
      back: "Back", next: "Continue", done: "Done",

      avatarTitle: "Your avatar",
      avatarLead: "Use a pixel-art image of yourself, facing forward, on a plain background. Don't have one? ChatGPT can create it in seconds.",
      chatgptTitle: "Create your avatar with ChatGPT",
      copyPrompt: "Copy the prompt", copied: "Copied ✓",
      chatgptStep2: 'Open <a href="https://chatgpt.com" target="_blank" rel="noopener">ChatGPT</a>, attach a photo of yourself and paste the prompt.',
      chatgptStep3: "Download the resulting image and drop it below.",
      showPrompt: "Show the prompt",
      dropTitle: "Drop your image here", dropSub: "or click to select a file", dropHint: "Drop your image here",
      bgTrouble: "Background not removed correctly?",
      cutout: "Remove the image's plain background", tolerance: "Tolerance",
      backToExample: "Back to the example avatar",
      statusNoMouth: "No mouth was detected in this image. Create your avatar with the ChatGPT prompt above: it produces the expected format.",
      statusNoCutout: "This image has no plain background: it is shown full frame, without a scene.",
      statusReady: "Your avatar is ready ✓",
      statusExample: "The example avatar is currently in use.",
      notImage: "This file is not an image.",
      avatarAdded: "Avatar added ✓",

      sceneTitle: "Background", sceneLead: "The scene shown behind your avatar.",
      sceneCozy: "Living room", sceneLoft: "Loft", sceneOffice: "Office",
      sceneCustom: "Custom image", sceneSolid: "Solid color", sceneGreen: "Green screen",
      neonText: "Neon sign text", bgImage: "Background image", color: "Color",
      avatarSize: "Avatar size", height: "Vertical position",

      micTitle: "Microphone",
      micLead: "Only the volume of your voice is analyzed, to animate the mouth. Nothing is recorded or transmitted.",
      micOn: "Turn on the microphone", micDenied: "Microphone access denied: allow it from the address bar, then try again.",
      micTalk: "Speak: your avatar's mouth should move.",
      sensitivity: "Sensitivity",
      sensitivityHelp: "Mouth moving while you are silent? Lower the sensitivity. Not moving enough? Increase it.",
      mouthLabel: "Mouth: {shape}",
      shape: { closed: "closed", small: "slightly open", mid: "A", wide: "wide A", E: "E / I / S", O: "O", O2: "wide O" },

      meetTitle: "Using it in Google Meet",
      noExtTitle: "First, install the extension (2 minutes)",
      browserAsk: "Which browser are you using?",
      downloadZip: "Download PyjamaCam",
      copy: "Copy",
      openAddress: "Open a new tab, paste this address and press Enter:",
      chrome1: "Download PyjamaCam, then <strong>double-click the ZIP file</strong> to unzip it.",
      chrome3: "Turn on <strong>Developer mode</strong> (top right of the page).",
      chrome4: "Click <strong>Load unpacked</strong> and select the unzipped <strong>PyjamaCam</strong> folder.",
      chrome5: "Click the puzzle icon 🧩 in the toolbar, pin <strong>PyjamaCam</strong>, then click its icon: the assistant opens.",
      firefox1: "Download PyjamaCam (no need to unzip it).",
      firefox3: "Click <strong>Load Temporary Add-on…</strong> and select the <strong>PyjamaCam.zip</strong> file. The assistant opens on its own.",
      firefox4: "Firefox removes the extension when it quits: after a restart, repeat steps 2 and 3.",
      meetStep1: "<strong>Open Google Meet</strong> (or reload the tab if it was already open).",
      openMeet: "Open Google Meet",
      meetStep2: "Click <strong>⋮</strong>, then <strong>Settings</strong> → <strong>Video</strong>. This works before or during a call.",
      meetStep3: "Under <strong>Camera</strong>, select <strong>“PyjamaCam”</strong>.",
      mirror: "Show my image unmirrored in Meet",
      mirrorHelp: "Meet mirrors your own self-view; participants see it the right way round. This option corrects it on your screen, but participants will then see it mirrored, including the neon text.",
      tipsTitle: "Good to know",
      tip1: "To switch back to your webcam, select it in the same place.",
      tip2: "Changes made here (background, avatar…) apply live in Meet.",
      tip3: "“PyjamaCam” not showing up? Reload the Meet page.",
      allSet: "Setup complete. In Meet, select the “PyjamaCam” camera.",
      updated: "Version {version} installed ✓ Reload your Google Meet tab to use it.",

      prompt: `Turn the person in the attached photo into a pixel-art avatar, keeping what makes them recognizable (hairstyle, hair color, beard, glasses, skin tone, top they're wearing).

Strict requirements:
- Square 1024×1024 image, retro pixel art with big pixels (about 32×32), flat colors, no gradients or blur.
- Bust seen straight from the front: head and shoulders centered, top of the head near the top of the image, shoulders touching the bottom.
- Single plain background color (for example sky blue), no pattern, no shadow, no scenery, and a different color from the hair and clothes.
- Neutral face, looking at the camera, eyes open.
- Closed mouth drawn as a simple dark horizontal line, clearly visible, with nothing covering it (no hand, mic, cigarette or mustache over it).
- No text, no frame, no border.`,
    },

    fr: {
      tagline: "Votre avatar en direct dans Google Meet, animé par votre voix. Aucune webcam nécessaire.",
      previewBadge: "Aperçu de la caméra",
      previewHint: "Activez le micro à l'étape 3 pour voir la bouche s'animer.",
      previewLive: "Parlez : c'est exactement ce que verront les participants dans Meet.",
      stepAvatar: "Avatar", stepScene: "Décor", stepMic: "Micro", stepMeet: "Google Meet",
      back: "Retour", next: "Continuer", done: "Terminé",

      avatarTitle: "Votre avatar",
      avatarLead: "Utilisez une image de vous en pixel art, de face, sur un fond uni. Vous n'en avez pas ? ChatGPT peut la créer en quelques secondes.",
      chatgptTitle: "Créer votre avatar avec ChatGPT",
      copyPrompt: "Copier le prompt", copied: "Copié ✓",
      chatgptStep2: 'Ouvrez <a href="https://chatgpt.com" target="_blank" rel="noopener">ChatGPT</a>, ajoutez une photo de vous et collez le prompt.',
      chatgptStep3: "Téléchargez l'image obtenue et déposez-la ci-dessous.",
      showPrompt: "Afficher le prompt",
      dropTitle: "Déposez votre image ici", dropSub: "ou cliquez pour la sélectionner", dropHint: "Déposez votre image ici",
      bgTrouble: "Le fond de l'image n'est pas correctement retiré ?",
      cutout: "Retirer le fond uni de l'image", tolerance: "Tolérance",
      backToExample: "Revenir à l'avatar d'exemple",
      statusNoMouth: "La bouche n'a pas été détectée sur cette image. Créez votre avatar avec le prompt ChatGPT ci-dessus : il produit le format attendu.",
      statusNoCutout: "Cette image n'a pas de fond uni : elle est affichée en plein cadre, sans décor.",
      statusReady: "Votre avatar est prêt ✓",
      statusExample: "L'avatar d'exemple est utilisé pour le moment.",
      notImage: "Ce fichier n'est pas une image.",
      avatarAdded: "Avatar ajouté ✓",

      sceneTitle: "Décor", sceneLead: "L'arrière-plan visible derrière votre avatar.",
      sceneCozy: "Salon", sceneLoft: "Loft", sceneOffice: "Bureau",
      sceneCustom: "Image personnelle", sceneSolid: "Couleur unie", sceneGreen: "Fond vert",
      neonText: "Texte du néon", bgImage: "Image d'arrière-plan", color: "Couleur",
      avatarSize: "Taille de l'avatar", height: "Position verticale",

      micTitle: "Micro",
      micLead: "Seul le volume de votre voix est analysé, pour animer la bouche. Rien n'est enregistré ni transmis.",
      micOn: "Activer le micro", micDenied: "Accès au micro refusé : autorisez-le depuis la barre d'adresse, puis réessayez.",
      micTalk: "Parlez : la bouche de votre avatar doit s'animer.",
      sensitivity: "Sensibilité",
      sensitivityHelp: "La bouche bouge en silence ? Baissez la sensibilité. Elle ne bouge pas assez ? Augmentez-la.",
      mouthLabel: "Bouche : {shape}",
      shape: { closed: "fermée", small: "entrouverte", mid: "A", wide: "A ouvert", E: "È / I / S", O: "O", O2: "O ouvert" },

      meetTitle: "Utilisation dans Google Meet",
      noExtTitle: "D'abord, installez l'extension (2 minutes)",
      browserAsk: "Quel navigateur utilisez-vous ?",
      downloadZip: "Télécharger PyjamaCam",
      copy: "Copier",
      openAddress: "Ouvrez un nouvel onglet, collez cette adresse et appuyez sur Entrée :",
      chrome1: "Téléchargez PyjamaCam, puis <strong>double-cliquez sur le fichier ZIP</strong> pour le décompresser.",
      chrome3: "Activez le <strong>Mode développeur</strong> (en haut à droite de la page).",
      chrome4: "Cliquez sur <strong>Charger l'extension non empaquetée</strong> et choisissez le dossier <strong>PyjamaCam</strong> décompressé.",
      chrome5: "Cliquez sur l'icône puzzle 🧩 de la barre d'outils, épinglez <strong>PyjamaCam</strong>, puis cliquez sur son icône : l'assistant s'ouvre.",
      firefox1: "Téléchargez PyjamaCam (inutile de le décompresser).",
      firefox3: "Cliquez sur <strong>Charger un module complémentaire temporaire…</strong> et choisissez le fichier <strong>PyjamaCam.zip</strong>. L'assistant s'ouvre tout seul.",
      firefox4: "Firefox retire l'extension quand il se ferme : après un redémarrage, refaites les étapes 2 et 3.",
      meetStep1: "<strong>Ouvrez Google Meet</strong> (ou rechargez l'onglet s'il était déjà ouvert).",
      openMeet: "Ouvrir Google Meet",
      meetStep2: "Cliquez sur <strong>⋮</strong>, puis <strong>Paramètres</strong> → <strong>Vidéo</strong>. Possible avant ou pendant l'appel.",
      meetStep3: "Dans <strong>Caméra</strong>, sélectionnez <strong>« PyjamaCam »</strong>.",
      mirror: "Afficher mon image à l'endroit dans Meet",
      mirrorHelp: "Meet affiche votre propre vidéo en miroir ; les participants la voient à l'endroit. Cette option la redresse sur votre écran, mais les participants la verront alors inversée, texte du néon compris.",
      tipsTitle: "Bon à savoir",
      tip1: "Pour revenir à votre webcam, sélectionnez-la au même endroit.",
      tip2: "Les modifications faites ici (décor, avatar…) s'appliquent en direct dans Meet.",
      tip3: "« PyjamaCam » n'apparaît pas ? Rechargez la page Meet.",
      allSet: "Configuration terminée. Dans Meet, sélectionnez la caméra « PyjamaCam ».",
      updated: "Version {version} installée ✓ Rechargez l'onglet Google Meet pour l'utiliser.",

      prompt: `Transforme la personne sur la photo jointe en avatar pixel art, en gardant ce qui la rend reconnaissable (coiffure, couleur des cheveux, barbe, lunettes, couleur de peau, haut porté).

Contraintes strictes :
- Image carrée 1024×1024, pixel art rétro à gros pixels (environ 32×32), couleurs en aplats, sans dégradé ni flou.
- Buste vu parfaitement de face : tête et épaules centrées, le haut de la tête près du haut de l'image, les épaules qui touchent le bas.
- Fond d'une seule couleur unie (par exemple bleu ciel), sans motif, sans ombre, sans décor, et d'une couleur différente des cheveux et des vêtements.
- Visage neutre, regard face caméra, yeux ouverts.
- Bouche fermée dessinée comme un simple trait horizontal sombre, bien visible, que rien ne cache (pas de main, micro, cigarette ou moustache par-dessus).
- Pas de texte, pas de cadre, pas de bordure.`,
    },
  };

  const lang = (navigator.language || "en").toLowerCase().startsWith("fr") ? "fr" : "en";
  const dict = STRINGS[lang];

  function t(key, vars = {}) {
    const s = key.split(".").reduce((o, k) => (o ? o[k] : undefined), dict) ?? key;
    return String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  }

  function apply(root = document) {
    document.documentElement.lang = lang;
    for (const el of root.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
    for (const el of root.querySelectorAll("[data-i18n-html]")) el.innerHTML = t(el.dataset.i18nHtml);
  }

  window.I18N = { lang, t, apply };
})();
