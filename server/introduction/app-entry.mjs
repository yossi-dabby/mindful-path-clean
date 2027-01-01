// Only release-owned content. No user state, redirect parameters, or app bundles.
const entryCopy = {
  en: {
    signInHelp: 'The sign-in screen uses your browser’s language when supported. After signing in, you’ll return to the app in English.',
    title: 'Your space in Mindful Path',
    lead: 'Track your mood, write in a thought journal or try a guided exercise. Explore the app tour without an account.',
    access: 'The personal space is by invitation. Sign in with the account that received your invitation.',
  },
  he: {
    signInHelp: 'השתמשו בחשבון שאליו נשלחה ההזמנה. מסך ההזדהות עשוי להופיע באנגלית. אחרי הכניסה תיפתח האפליקציה בעברית.',
    title: 'כניסה ל־Mindful Path',
    lead: 'היכנסו ליומן, למטרות ולתרגולים שלכם. אפשר גם לצאת לסיור בלי להתחבר.',
    access: 'הכניסה למרחב האישי היא למוזמנים בלבד.',
  },
  es: {
    signInHelp: 'La pantalla de acceso puede aparecer en el idioma del navegador o en inglés. Al iniciar sesión, volverás a la aplicación en español.',
    title: 'Tu espacio en Mindful Path',
    lead: 'Registra tu estado de ánimo, escribe en el diario de pensamientos o prueba un ejercicio guiado. Puedes recorrer la aplicación sin una cuenta.',
    access: 'El acceso al espacio personal es por invitación. Inicia sesión con la cuenta que recibió la invitación.',
  },
  fr: {
    signInHelp: 'La page de connexion peut apparaître dans la langue du navigateur ou en anglais. Une fois connecté, vous retrouverez l’application en français.',
    title: 'Votre espace Mindful Path',
    lead: 'Suivez votre humeur, tenez un journal de pensées ou essayez un exercice guidé. Découvrez l’application sans créer de compte.',
    access: 'L’espace personnel est accessible sur invitation. Connectez-vous avec le compte qui a reçu votre invitation.',
  },
  de: {
    signInHelp: 'Die Anmeldung kann in der Browsersprache oder auf Englisch erscheinen. Nach der Anmeldung öffnet sich die App auf Deutsch.',
    title: 'Ihr Bereich bei Mindful Path',
    lead: 'Halten Sie Ihre Stimmung fest, führen Sie ein Gedankentagebuch oder probieren Sie eine angeleitete Übung aus. Die App-Tour ist ohne Konto verfügbar.',
    access: 'Der persönliche Bereich ist nur auf Einladung zugänglich. Melden Sie sich mit dem Konto an, das die Einladung erhalten hat.',
  },
  it: {
    signInHelp: 'La schermata di accesso potrebbe essere in inglese. Dopo aver effettuato l’accesso, l’app si aprirà in italiano.',
    title: 'Il tuo spazio su Mindful Path',
    lead: 'Monitora il tuo umore, scrivi nel diario dei pensieri o prova un esercizio guidato. Puoi esplorare l’app senza un account.',
    access: 'Lo spazio personale è accessibile solo su invito. Accedi con l’account che ha ricevuto l’invito.',
  },
  pt: {
    signInHelp: 'O início de sessão pode aparecer no idioma do navegador ou em inglês. Depois de iniciar sessão, a aplicação abre em português.',
    title: 'O seu espaço no Mindful Path',
    lead: 'Registe o seu estado de espírito, escreva no diário de pensamentos ou experimente um exercício guiado. Pode fazer a visita à aplicação sem conta.',
    access: 'O acesso ao espaço pessoal é feito por convite. Inicie sessão com a conta que recebeu o convite.',
  },
};

export function getEntryCopy(lang) {
  return Object.hasOwn(entryCopy, lang) ? entryCopy[lang] : entryCopy.en;
}

// Plain, publisher-owned text only. Credentials and recovery stay on the private host.
export const HEBREW_SIGN_IN_GUIDE = `
  <div class="entry-recovery">
    <p>הכניסה לא הצליחה? אם מופיעה הודעה על פרטים שגויים
      (<bdi dir="ltr" lang="en">Invalid credentials</bdi>), בדקו את כתובת הדוא״ל ואת הסיסמה ונסו שוב.</p>
    <a href="https://app.mindful-path.me/forgot-password?lang=he">שכחתם סיסמה? איפוס סיסמה בעברית</a>
  </div>
  <details class="entry-guide">
    <summary>עזרה במסך הכניסה באנגלית</summary>
    <ol>
      <li>בשדה <bdi lang="en" dir="ltr">Email</bdi> הקלידו את כתובת הדוא״ל שקיבלה את ההזמנה.</li>
      <li>בשדה <bdi lang="en" dir="ltr">Password</bdi> הקלידו את הסיסמה ובחרו <bdi lang="en" dir="ltr">Sign in</bdi> כדי להיכנס.</li>
    </ol>
    <p>שכחתם את הסיסמה? בחרו <bdi lang="en" dir="ltr">Forgot password?</bdi> ובקשו קישור לדוא״ל. לחזרה למסך הכניסה בחרו <bdi lang="en" dir="ltr">Back to sign in</bdi>.</p>
    <p>אם אין לכם גישה, ודאו שפתחתם את ההזמנה בחשבון הנכון. אין לשלוח סיסמה או קוד אימות לתמיכה.</p>
  </details>`;

export const ENTRY_CSS = `
.entry .hero-copy{padding-block:10px}
.entry h1{font-size:clamp(36px,4vw,59px);line-height:1.12;text-wrap:balance}
.entry .lede{margin-block:18px 24px}
.entry-access{display:flex;align-items:flex-start;gap:10px;margin:20px 0 0;max-width:56ch;font-size:15px;color:var(--deep)}
.entry-access svg{flex:none;margin-block-start:2px}
.entry-help{margin:8px 0 0;max-width:56ch;font-size:15px;line-height:1.55;overflow-wrap:anywhere}
.entry-recovery{max-width:52ch;margin-block-start:12px;font-size:16px;color:var(--deep);line-height:1.55}
.entry-recovery p{margin:0}
.entry-recovery a{display:inline-flex;align-items:center;min-height:44px;font-weight:650;text-decoration:underline;text-underline-offset:4px}
.entry-recovery a:focus-visible{outline:3px solid currentColor;outline-offset:2px}
.entry-guide{max-width:52ch;margin-block:6px 0;color:var(--deep);font-size:16px;line-height:1.6}
.entry-guide summary{padding-block:12px;cursor:pointer;font-weight:650;text-decoration:underline;text-underline-offset:4px}
.entry-guide summary:focus-visible{outline:3px solid currentColor;outline-offset:2px}
.entry-guide ol{margin:12px 0 0;padding-inline-start:1.4em}
.entry-guide p,.entry-guide li{margin:0 0 10px}
.entry-guide bdi{font-weight:650;white-space:nowrap}
.entry-policies{display:flex;flex-wrap:wrap;gap:0 22px}
.entry-policies a{display:inline-flex;align-items:center;min-height:44px;text-decoration:underline;text-underline-offset:3px}
.entry .entry-policies+.hero-buttons{margin-top:8px}
.entry-art{background:url('/art/botanical/landscape.svg') center bottom/cover no-repeat,linear-gradient(135deg,#e2f0e9,#fcf3d9);border:1px solid var(--line);border-radius:32px;padding:clamp(20px,3vw,46px)}
.entry-paper{background:var(--white);padding:clamp(22px,2.5vw,36px);border-radius:8px 24px 24px 8px;box-shadow:0 14px 36px #183c3421;border-inline-start:7px solid #387268}
[dir=rtl] .entry-paper{border-radius:24px 8px 8px 24px}
.entry-art h2{display:flex;align-items:center;gap:12px;font-size:21px;margin:0 0 18px}
.entry-art dl{margin:0}
.entry-art dt{font-size:13px;font-weight:720;color:var(--muted)}
.entry-art dd{margin:3px 0 14px;font-size:17px;line-height:1.46}
.entry-art dd:last-child{margin-bottom:0;color:var(--deep);font-weight:650}
.entry-art dt:last-of-type{padding-block-start:15px;border-block-start:1px solid var(--line)}
.entry-art small{display:block;margin-top:20px;font-size:13px;color:var(--muted)}
.entry-plan{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:clamp(22px,5vw,76px);padding-block:32px;border-block-start:1px solid var(--line);margin-bottom:28px}
.entry-plan h2{font-size:26px;margin:0 0 12px}
.entry-plan p{margin:0 0 10px}
.entry-plan .price{font-size:30px;line-height:1.35}
.entry-plan .inline-link{display:inline-flex;align-items:center;min-height:44px}
.entry :is(h2,p,dd,dt,small){overflow-wrap:anywhere}
@media(max-width:780px){.entry-plan{grid-template-columns:1fr}.entry-art{padding:18px}.entry .hero-grid{grid-template-columns:1fr}.entry-paper{padding:20px}.entry .hero-copy{padding:0}}
`;
