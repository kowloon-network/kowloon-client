# Translation glossary

Draft translations (es, ar) were machine-drafted by Claude and need review by
native speakers. Use these terms everywhere so the same idea always gets the
same word. Keys never change; only values are translated.

## Fixed rules

- "Kowloon" is a name: never translate or transliterate it.
- Keep every `{{placeholder}}` exactly (including formats like
  `{{count, number}}`), every `$t(...)` nesting, and every inline tag
  (`<actor>...</actor>`, `<1>...</1>`, `<link>...</link>`) with its text inside.
- Keep emoji, URLs, `@handles`, `@public`, product names (GitHub, Android,
  iOS, MinIO, S3, SMTP, Markdown, RSS ...) as they are.
- Keep the ellipsis character "…" where English uses it.
- Spanish: informal "tú", sentence case, no inverted-case title styling.
  Use opening marks (¿ ¡).
- Arabic: Modern Standard Arabic, second person masculine singular
  imperatives (the usual app convention), Arabic comma "،" and question
  mark "؟". Digits come from the `number` formatter, don't hard-code them.

## Plurals

i18next picks the suffix from `Intl.PluralRules`:

- en: `_one`, `_other`
- es: `_one`, `_many`, `_other` (`_many` = millions; same text as `_other`)
- ar: `_zero`, `_one`, `_two`, `_few`, `_many`, `_other`

Every key that has a plural form in English gets all of the target
language's forms. A bare key that English uses as its singular (for example
`members` next to `members_other`) stays too.

## Terms

| English | Spanish (es) | Arabic (ar) | Notes |
|---|---|---|---|
| Kowloon | Kowloon | Kowloon | never translated |
| post (noun) | publicación | منشور (pl. منشورات) | |
| post (verb) | publicar | نشر / انشر | |
| reply | respuesta / responder | رد (pl. ردود) / ردّ | |
| react, reaction | reaccionar, reacción | تفاعل (pl. تفاعلات) | |
| circle | círculo | دائرة (pl. دوائر) | a private list of people you read |
| group | grupo | مجموعة (pl. مجموعات) | a shared space people join |
| member | miembro | عضو (pl. أعضاء) | |
| feed | feed (el feed, los feeds) | الخلاصة (pl. الخلاصات) | |
| timeline | cronología | الخط الزمني | |
| Discover | Descubrir | استكشف | screen name |
| server | servidor | خادم (pl. خوادم) | |
| Community (audience) | Comunidad | المجتمع | members of this server |
| Public (audience) | Público | عام | |
| Only Me | Solo yo | أنا فقط | |
| audience | audiencia | الجمهور | who can see a post |
| bookmark | marcador | إشارة مرجعية (pl. إشارات مرجعية) | |
| page | página | صفحة | |
| Note / Article / Media / Link / Event | Nota / Artículo / Multimedia / Enlace / Evento | ملاحظة / مقالة / وسائط / رابط / فعالية | post types |
| profile | perfil | الملف الشخصي | |
| settings | ajustes | الإعدادات | |
| preferences | preferencias | التفضيلات | |
| notification | notificación | إشعار (pl. إشعارات) | |
| mention | mención / mencionar | إشارة / أشار إليك | |
| block / unblock | bloquear / desbloquear | حظر / إلغاء الحظر | |
| mute / unmute | silenciar / dejar de silenciar | كتم / إلغاء الكتم | |
| report | denunciar / denuncia | إبلاغ / بلاغ | |
| content warning | aviso de contenido | تحذير المحتوى | |
| sensitive | sensible | حساس | |
| moderator | moderador | مشرف (pl. مشرفون) | |
| admin (person) | administrador | مدير (pl. مدراء) | |
| Admin (screen) | Administración | الإدارة | |
| invite | invitación / invitar | دعوة / ادعُ | |
| join request | solicitud para unirse | طلب انضمام | |
| sign in / sign out | iniciar sesión / cerrar sesión | تسجيل الدخول / تسجيل الخروج | |
| register, sign up | registrarse | إنشاء حساب | |
| account | cuenta | حساب | |
| handle, username | nombre de usuario | اسم المستخدم | |
| upload | subir | رفع | |
| federation, federate | federación, federar | الاتحاد، الاتحاد مع | between Kowloon servers |
| blocklist | lista de bloqueo | قائمة الحظر | |
| ban (a person) | expulsar | طرد | admin action; "block" stays bloquear / حظر |
| defederate, Defederated | desfederar, Desfederados | قطع الاتحاد، المقطوعة | stop federating with a server |
| Discover shelf / section | sección | رف | curated Discover rows |
| heart (circle) | me encanta | إعجاب | Arabic word means "like"; needs review |
| toast | aviso emergente | إشعار منبثق | |
