// The registration form's error messages in French (api/register.js and
// api/_signupCheck.js answer in English). Matched on how the English begins.
window.hfFrenchError = function (message) {
  var tour = " Pour découvrir HarvestFlow d’abord, écrivez à Adeniyi sur WhatsApp au +44 7823 782762 pour une visite guidée.";
  var known = [
    ["Please fill in all required fields", "Veuillez remplir tous les champs obligatoires."],
    ["Please tick the box", "Veuillez cocher la case pour confirmer que vous inscrivez votre église pour un usage réel." + tour],
    ["Please enter your church's real name", "Veuillez saisir le vrai nom de votre église. HarvestFlow est réservé aux églises qui vont l’utiliser, pas aux tests." + tour],
    ["Please enter the pastor's or admin's full name", "Veuillez saisir le nom complet du pasteur ou de l’administrateur (prénom et nom)."],
    ["Please enter the town or city", "Veuillez saisir la ville où votre église se réunit."],
    ["Please enter a valid email", "Veuillez saisir une adresse e-mail valide."],
    ["Please use an email address you'll keep", "Veuillez utiliser une adresse e-mail permanente (pas une boîte temporaire) : votre lien de connexion et vos rappels y seront envoyés."],
    ["Please enter a phone number", "Veuillez saisir un numéro de téléphone où vous joindre, avec l’indicatif de votre pays."],
    ["This email already has", "Cette adresse e-mail a déjà un accès HarvestFlow. Connectez-vous sur app.harvestflows.com (avec « Mot de passe oublié ? » si besoin) ou écrivez à support@harvestflows.com."],
    ["Something went wrong", "Une erreur est survenue et votre église n’a pas été inscrite. Réessayez dans une minute ou écrivez à support@harvestflows.com."]
  ];
  for (var i = 0; i < known.length; i++) if (message.indexOf(known[i][0]) === 0) return known[i][1];
  return message;
};
