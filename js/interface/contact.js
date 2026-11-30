/**
 * Bouton « Copier l'adresse » de la section Contact.
 * Si le presse-papiers est refusé par le navigateur, l'adresse est sélectionnée
 * pour que le visiteur puisse la copier lui-même.
 */
export function activerCopieAdresse() {
  const bouton = document.getElementById('copy');
  const adresse = document.getElementById('mail');
  const libelleInitial = bouton.textContent;

  const afficher = (texte) => {
    bouton.textContent = texte;
    setTimeout(() => (bouton.textContent = libelleInitial), 2200);
  };

  const selectionnerAdresse = () => {
    const plage = document.createRange();
    plage.selectNodeContents(adresse);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(plage);
    afficher('Adresse sélectionnée');
  };

  bouton.addEventListener('click', () => {
    if (!navigator.clipboard) return selectionnerAdresse();
    navigator.clipboard.writeText(adresse.textContent.trim())
      .then(() => afficher('Adresse copiée ✓'), selectionnerAdresse);
  });
}
