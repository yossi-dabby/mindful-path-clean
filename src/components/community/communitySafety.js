const copy = {
  he: ['שתפו מנסיונכם בלי פרטים מזהים ובלי עצות רפואיות. הפורום אינו מוקד חירום.', 'פנייה לעזרה', 'הסירו כתובות דוא״ל ומספרי טלפון לפני הפרסום.', 'דיווח על הפוסט', 'פתיחת טיוטת דוא״ל', 'הטיוטה כוללת רק את מזהה הפוסט. הדיווח יישלח רק בשליחה מתיבת הדוא״ל שלכם.', 'הסתרת הפוסט בדפדפן זה', 'השתקת פוסטים של הכותב בדפדפן זה', 'ביטול הסתרה', 'התוכן מוסתר.', 'חבר בקהילה'],
  en: ['Share your experience without identifying details or medical advice. This forum is not an emergency service.', 'Get help', 'Remove email addresses and phone numbers before posting.', 'Report post', 'Open email draft', 'The draft contains only the post ID. Send the email yourself to submit the report.', 'Hide post in this browser', 'Mute posts by this author in this browser', 'Undo hiding', 'Content hidden.', 'Community member'],
  es: ['Comparte tu experiencia sin datos personales ni consejos médicos. El foro no atiende emergencias.', 'Buscar ayuda', 'Quita correos y teléfonos antes de publicar.', 'Denunciar publicación', 'Abrir borrador de correo', 'El borrador solo incluye el identificador de la publicación. Envía el correo para hacer la denuncia.', 'Ocultar en este navegador', 'Silenciar a este autor en este navegador', 'Volver a mostrar', 'Contenido oculto.', 'Miembro de la comunidad'],
  fr: ['Partagez votre expérience sans données personnelles ni conseils médicaux. Ce forum ne gère pas les urgences.', 'Obtenir de l’aide', 'Retirez les adresses e-mail et numéros de téléphone avant de publier.', 'Signaler ce message', 'Ouvrir un brouillon', 'Seul l’identifiant du message est inclus. Envoyez le courriel pour transmettre le signalement.', 'Masquer dans ce navigateur', 'Masquer les messages de cet auteur dans ce navigateur', 'Réafficher', 'Contenu masqué.', 'Membre de la communauté'],
  de: ['Teile deine Erfahrung ohne persönliche Daten oder medizinische Ratschläge. Das Forum ist kein Notdienst.', 'Hilfe finden', 'Entferne E-Mail-Adressen und Telefonnummern vor dem Posten.', 'Beitrag melden', 'E-Mail-Entwurf öffnen', 'Der Entwurf enthält nur die Beitrags-ID. Sende die E-Mail, um den Beitrag zu melden.', 'In diesem Browser ausblenden', 'Beiträge dieses Autors in diesem Browser ausblenden', 'Wieder anzeigen', 'Inhalt ausgeblendet.', 'Community-Mitglied'],
  it: ['Condividi esperienze senza dati personali o consigli medici. Il forum non gestisce emergenze.', 'Chiedi aiuto', 'Rimuovi indirizzi email e numeri di telefono prima di pubblicare.', 'Segnala il post', 'Apri bozza email', 'La bozza contiene solo l’ID del post. Invia l’email per completare la segnalazione.', 'Nascondi in questo browser', 'Nascondi i post di questo autore in questo browser', 'Mostra di nuovo', 'Contenuto nascosto.', 'Membro della comunità'],
  pt: ['Compartilhe experiências sem dados pessoais nem conselhos médicos. O fórum não atende emergências.', 'Buscar ajuda', 'Remova emails e números de telefone antes de publicar.', 'Denunciar publicação', 'Abrir rascunho de email', 'O rascunho inclui apenas o ID da publicação. Envie o email para concluir a denúncia.', 'Ocultar neste navegador', 'Ocultar publicações deste autor neste navegador', 'Mostrar de novo', 'Conteúdo oculto.', 'Membro da comunidade'],
};

export function safetyCopy(language) {
  const [guide, help, remove, report, draft, notice, hide, mute, undo, hidden, member] =
    copy[language?.split('-')[0]] || copy.en;
  return { guide, help, remove, report, draft, notice, hide, mute, undo, hidden, member };
}

export function containsContact(data) {
  const values = [data.title, data.content, ...(data.tags || [])];
  return values.some(value => /[^\s@]+@[^\s@]+\.[^\s@]+|(?:\+?\d[ ().-]*){8}\d/u.test(value));
}

export function publicName(value, fallback) {
  return typeof value === 'string' && value.trim() && !value.includes('@') && !containsContact({ title: value })
    ? value.trim() : fallback;
}

const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,96}$/u.test(id) && !id.startsWith('temp-');
export function reportLink(postId, address) {
  return validId(postId) ? 'mailto:' + address + '?subject=' + encodeURIComponent('Community report #' + postId) : null;
}

// Never group anonymous posts, even if the API returned an author identifier.
export function hideKey(owner, post) {
  if (!validId(owner) || !validId(post?.id)) return null;
  const prefix = 'mp:forum:hidden:' + owner + ':';
  if (!post.is_anonymous && validId(post.created_by_id) && post.created_by_id !== owner) {
    return prefix + 'author:' + post.created_by_id;
  }
  return prefix + 'post:' + post.id;
}
