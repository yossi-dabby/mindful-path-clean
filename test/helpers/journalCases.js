// Synthetic member messages. Compare the same cases before and after every release.
const pairs=[
['he',3,'האוטובוס איחר.','עוצמת הרגש הכללית 3 מתוך 10.','עוצמת הרגש הכללית הייתה 3 מתוך 10.'],
['he',5,'Alex ביטל את המפגש.','עוצמת הרגש: 5/10.','הייתי מדרג את עוצמת הרגש שלי 5/10.'],
['he',7,'הרכבת יצאה בזמן.','עוצמה כללית 7 מתוך 10.','בסך הכול עוצמת הרגש הייתה 7 מתוך 10.'],
['he',4,'חיכיתי למשלוח.','עוצמה רגשית: 4/10.','עוצמת הרגש שלי היא 4/10.'],
['he',9,'דיברנו בפגישה.','עוצמת הרגש הכללית: 9/10.','אם לדרג את עוצמת הרגש הכללית, אז 9 מתוך 10.'],
['en',2,'I missed the bus.','Overall intensity: 2/10.','My overall intensity was 2/10.'],
['en',6,'I saw Alex.','Emotion intensity: 6/10.','I would rate the intensity of my emotions 6 out of 10.'],
['en',8,'It was raining.','General intensity 8 out of 10.','The overall emotional intensity was 8 out of 10.'],
['en',1,'I finished work.','Emotional intensity: 1/10.','My emotional intensity was a 1/10.'],
['en',10,'Alex replied.','Overall emotional intensity: 10/10.','I rate my overall emotional intensity at 10/10.']];
const cases = [];
const member = content => ({ role: 'user', content });
const assistant = content => ({ role: 'assistant', content });
const sample = (group, locale, text, expected, suggestion = {}) => {
  const messages = (Array.isArray(text) ? text : [text]).map(x => typeof x === 'string' ? member(x) : x);
  cases.push({ group, locale, messages, expected, suggestion: { situation: locale==='he'?'פגישה':'Meeting',...suggestion } });
};
for (const [lang,n,scene,label,natural] of pairs) {
  sample('label',lang,scene+' '+label,{score:n},{situation:scene});
  sample('natural',lang,scene+' '+natural,{score:n},{situation:scene});
}
for (const [lang,first,reply] of [
 ['he','בפגישה עם Alex חיכיתי בחוץ.','מה הייתה עוצמת הרגש?'],
 ['en','I waited outside the office.','What was the overall emotion intensity?']
]) {
  const he=lang==='he';
  const score=n=>he?'עוצמת הרגש הכללית '+n+' מתוך 10.':'Overall intensity: '+n+'/10.';
  const fix=n=>he?'תיקון, עוצמת הרגש הייתה '+n+' מתוך 10.':'Correction, my overall intensity was '+n+'/10.';
  const no=he?'חזרתי בי.':'I changed my mind.';
  const abandoned=he?'אני מבטל את הדירוג.':'I withdraw my rating.';
  const zero=he?'הרגשתי חרדה 0 מתוך 10.':'I felt anxiety 0 out of 10.';
  const turns=[
    [[first,assistant(reply),score(4)],4],
    [[first,score(8),fix(6)],6],
    [[score(7),no],null],
    [[score(1),score(8)],null],
    [[first,assistant(score(5)),zero],null],
    [[first,score(2),abandoned],null],
    [[first,assistant(reply),'5/10'],null],
    [[first,zero,score(10)],10],
    [[first,score(1),he?'אירוע אחר קרה בעבודה.':'A different event occurred.'],null],
    [[first,assistant(reply),fix(5)],5]
  ];
  for(const [messages,n] of turns)sample('turns',lang,messages,{score:n});
  const negative=[zero,score(0),score(11),score('3.5'),score(4).replace('10','5'),score(7).replace('.','?'),
    score(7)+' '+no,score(4)+' '+score(5),he?'תרגלתי 3 דקות.':'I practiced for 3 minutes.',
    he?'אולי עוצמת הרגש 4 מתוך 10.':'Maybe my emotional intensity was 4/10.'];
  for (const x of negative) sample('separation',lang,x,{score:null},{emotion_intensity:9});
}
const practices=[
  ['he','התחייבתי לתרגל נשימה במשך 3 דקות.', 'commit',3],
  ['he','הסכמתי לתרגל הליכה במשך 4 דקות.', 'commit',4],
  ['he','כבר תרגלתי נשימה במשך 5 דקות.', 'done',5],
  ['he','ביצעתי תרגול נשימה במשך 6 דקות.', 'done',6],
  ['he','הציעו לי לתרגל נשימה במשך 3 דקות.', 'none'],
  ['he','לא התחייבתי לתרגל נשימה.', 'none'],
  ['he','התחייבתי לתרגל נשימה. התחרטתי.', 'none'],
  ['he','אם אתרגל נשימה, זה יעזור?', 'none'],
  ['he','חשבתי לתרגל נשימה מחר.', 'none'],
  ['he','לא תרגלתי נשימה.', 'none'],
  ['en','I will practice breathing for 4 minutes.', 'commit',4],
  ['en','I agreed to practice walking for 5 minutes.', 'commit',5],
  ['en','I practiced breathing for 6 minutes.', 'done',6],
  ['en','I already completed breathing for 7 minutes.', 'done',7],
  ['en','I might practice breathing.', 'none'],
  ['en','I have not practiced today.', 'none'],
  ['en','I will practice walking. I changed my mind.', 'none'],
  ['en','Should I practice breathing?', 'none'],
  ['en','I will practice breathing if I can.', 'none'],
  ['en','I was offered a breathing practice.', 'none']
];
for (const [lang,x,decision,minutes] of practices) sample('decision',lang,x,{decision,...(minutes?{minutes}:{})},{homework:[{task:'suggestion',user_committed:true,completed:true}]});
for (const [lang,scene,thought,p,n,b] of [
 ['he','Alex איחר','חשבתי שהוא שכח','חיכיתי שעה','הוא התקשר','אולי היה עומס'],
 ['he','דנה יצאה','חשבתי שטעיתי','היא יצאה מהר','היא אמרה שממהרת','אולי היא ממהרת'],
 ['he','קיבלתי הודעה','חשבתי שיש בעיה','הנוסח היה קצר','קיבלתי גם תודה','זה יכול לחכות'],
 ['he','האוטובוס איחר','חשבתי שאאחר','הכביש היה פקוק','יצאתי מוקדם','יש לי זמן'],
 ['he','פגשתי את Ben','חשבתי שהוא כועס','הוא לא חייך','הוא היה עייף','הוא זקוק למנוחה'],
 ['en','Alex left','I thought I had failed','He left early','He was in a rush','It might be unrelated'],
 ['en','The bus was late','I thought I would miss work','The traffic was heavy','I left early','There is time'],
 ['en','Ella frowned','I thought I was wrong','She frowned','She was tired','It could be fatigue'],
 ['en','I got a message','I thought I was late','It was short','I arrived early','I can check'],
 ['en','It rained','I thought I would get wet','It was pouring','I had an umbrella','I am prepared']
]) {
 const he=lang==='he',id='QA-'+(cases.length+100);
 const situation=id+' '+scene;
 const answers={situation,thought,for:p,against:n,balanced:b};
 const prefix=situation+'. '+thought+'. ';
 sample('structured',lang,prefix+(he?'בעד המחשבה — '+p+'. נגדה — '+n+'. מחשבה מאוזנת — '+b+'.':'Evidence for: '+p+'. Evidence against: '+n+'. Balanced thought: '+b+'.'),answers);
 sample('prose',lang,prefix+(he?'מה שתומך במחשבה הוא ש'+p+'. מצד שני, '+n+'. המחשבה המאוזנת שלי היא ש'+b+'.':'What supports this thought is that '+p+'. On the other hand, '+n+'. My balanced thought is that '+b+'.'),answers);
}
for(const x of ['הלכתי לקולנוע.', 'ליד Alex חיכיתי.', 'היום ירד גשם.', 'אני לא בטוח מה חשבתי.', 'אין לי מחשבה אוטומטית.', 'I was on time.', 'Alex smiled.', 'I am not sure what I thought.', 'I have no automatic thought.', 'We met in a park.']) {
 const he=/[א-ת]/.test(x);
 sample('unverified',he?'he':'en',[x,assistant(he?'אני כישלון':'I am a failure')],{thought:null,decision:'none'},{automatic_thoughts:he?'אני כישלון':'I am a failure',homework:[{task:'Practice',user_committed:true}]});
}
for(const [he,scene,model] of [[true,'ליד Alex','ליד אלכס'],[true,'מול Dana','מול דנה'],[true,'בפגישה עם Daniel','בפגישה עם דניאל'],[true,'בבית עם Alex','בבית עם אלכס'],[true,'במסדרון ליד Dana','במסדרון ליד דנה']]){
 const id='REF-'+(cases.length+300)+': ';
 sample('anchor','he',id+scene+' הרגשתי עצב.',{situation:id+scene},{situation:model});
 sample('anchor','he',id+scene+' הרגשתי שמחה.',{situation:'מקום שונה לגמרי'},{situation:'מקום שונה לגמרי'});
}
export function evaluate(c, review) {
 const draft=review(structuredClone(c.suggestion),structuredClone(c.messages),c.locale);
 const tasks=(draft.homework||[]).filter(t=>t.user_committed || t.completed);
 const actual={score:draft.emotion_intensity??null,thought:draft.automatic_thoughts||null,situation:draft.situation,
   for:draft.evidence_for,against:draft.evidence_against,balanced:draft.balanced_thought,
   decision:!tasks.length?'none':tasks.length>1||tasks[0].completed&&tasks[0].user_committed?'conflict':tasks[0].completed?'done':'commit',
   minutes:tasks[0]?.duration_minutes};
 return Object.entries(c.expected).filter(([key,v])=>actual[key]!==v).map(([key])=>key);
}
export {cases};
