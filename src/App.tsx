import React, { useEffect, useMemo, useState } from "react";

/**
 * ARBOX Interactive Trainer
 * - נושאים ראשיים + תתי-כפתורים (children)
 * - מודאל מציג נושא ראשי או תת-נושא
 * - כפתור "העתקת שלבים"
 * - RTL + Tailwind
 * - Dark Mode toggle (שמור ב-localStorage)
 */

/* ==== טיפוסים ==== */
type SubTopic = {
  id: string;
  title: string;
  summary?: string;
  steps?: string[];
  videoUrl?: string;
  note?: string;     // הערה/דגשים (אופציונלי)
  tags?: string[];   // תגיות (לתתי-נושאים)
};

type Topic = {
  id: string;
  title: string;
  summary?: string;
  steps?: string[];
  tags?: string[];
  videoUrl?: string;
  note?: string;     // הערה/דגשים (אופציונלי)
  children?: SubTopic[];
};

/* ==== צ'ק-ליסט יומי (לפי בקשתך) ==== */
type DailyItem = { id: string; label: string };
const DAILY_CHECKS: DailyItem[] = [
  { id: "review-today-cancel", label: "מעבר על כל היומן של היום לראות אם יש אימונים שצריכים להתבטל" },
  { id: "reset-morning-messages", label: "איפוס הודעות שנשלחו בבוקר המוקדם ובמהלך הלילה" },
  { id: "instagram-dms", label: "לעבור על הודעות שנשלחו באינסטגרם" },
  { id: "story-open-classes", label: "לעדכן בסטורי על אימונים פנויים" },
  { id: "studio-supplies", label: "לעבור בסטודיו לבדוק חוסרים (נייר טואלט/מגבונים/סוללות/סבון ידיים)" },
  { id: "recheck-cancel", label: "לבדוק שוב האם יש אימונים שצריך לבטל" },
  // 🆕 תוספות שביקשת – נכנסות אחרי "לבדוק שוב..."
  { id: "reset-midday-messages", label: "איפוס הודעות באמצע היום" },
  { id: "check-tomorrow-morning-cancel", label: "בדיקת אימוני בוקר של מחר לראות אם יש אימונים שצריך לבטל" },
  // וכרגיל ממשיכים
  { id: "reset-end-of-day", label: "איפוס הודעות בסוף יום" },
];

/* כלי עזר לשמירת מצב יומי */
const todayKey = () => {
  // מפתח יומי לפי תאריך מקומי (YYYY-MM-DD)
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `arbox_daily_${yyyy}-${mm}-${dd}`;
};

type DailyState = Record<string, boolean>;

/* ==== צ'ק-ליסט אישי (פריטים קבועים) ==== */
type CustomItem = { id: string; label: string; done: boolean };
const CUSTOM_KEY = "arbox_custom_checks";

/* ==== Theme (Dark/Light) ==== */
type ThemeMode = "light" | "dark";
const THEME_KEY = "arbox_theme";

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    if (saved === "dark" || saved === "light") return saved;
  } catch {}
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

function applyThemeClass(mode: ThemeMode) {
  const root = document.documentElement;
  const body = document.body;
  if (mode === "dark") {
    root.classList.add("dark");
    body.classList.add("dark");
  } else {
    root.classList.remove("dark");
    body.classList.remove("dark");
  }
}

/* ==== נתונים ==== */
const TOPICS: Topic[] = [
  {
    id: "freeze-membership",
    title: "הקפאות",
    summary: "בחר סוג הקפאה להדרכה מפורטת",
    tags: ["מנויים", "יום-יום"],
    note:
      "מאושרות הקפאות בעקבות מצב רפואי – לבקש מהמתאמן אסמכתא רפואית. הקפאות בעקבות מילואים – לבקש צו מילואים עדכני עם תאריכים, ולפי זה לקבוע את ההקפאה.",
    steps: [
      "נכנס לפרופיל משתמש",
      "בוחר את לשונית \"חברויות ורכישות\"",
      "בוחר את המסלול הרלוונטי ולוחץ על כפתור ההקפאה (כפתור עגול אפור עם שני קווים ישרים)",
      "בוחר את סיבת ההקפאה הרלוונטית",
      "מוסיף תיאור קצר על סיבת ההקפאה",
      "בוחר את הימים הרלוונטיים"
    ],
    children: [
      {
        id: "freeze-cards",
        title: "הקפאת כרטיסיות",
        steps: [
          "להיכנס לפרופיל המשתמש",
          "לבחור בלשונית \"חברויות ורכישות\"",
          "לאתר את הכרטיסייה הרצויה וללחוץ על אייקון ההקפאה (כפתור עגול אפור עם שני קווים)",
          "לבחור את סיבת ההקפאה מתוך הרשימה",
          "להוסיף תיאור קצר (אופציונלי)",
          "לבחור את טווח התאריכים להקפאה → שמירה",
          "לוודא שהתוקף של הכרטיסייה עודכן אוטומטית"
        ],
        note:
          "ברגע שמקפיאים כרטיסיה רגילה המערכת מבצעת את החישוב ימים באופן אוטומטי ומוסיפה את ימי ההקפאה לתוקף של הכרטיסיה",
        tags: ["כרטיסייה", "תוקף", "מדיניות"]
      },
      {
        id: "freeze-sub13",
        title: "הקפאת מנוי 13",
        steps: [
          "לפתוח פרופיל משתמש",
          "לעבור ללשונית \"חברויות ורכישות\"",
          "לבחור את מנוי 13 אימונים בחודש",
          "ללחוץ על הקפאה",
          "לבחור סיבה ולהוסיף תיאור קצר",
          "לבחור טווח תאריכים → שמירה",
          "בסוף החודש: לברר כמה אימונים בוצעו בפועל; אם לא הושלמו 13 – לחשב זיכוי חלקי לפי ההערה"
        ],
        note:
          "מנוי 13 כולל 13 אימונים בכל חודש; החיוב ב-01 לכל חודש. הקפאה לא מבטלת את הצורך להשלים 13 אימונים בחודש, אלא אם לא הושלמו – אז מזכים חלקית לפי ממוצע שבועי ≈ 3 אימונים (13 לחודש ≈ 3 לשבוע). סוף חודש: המתאמן מעדכן כמה אימונים ביצע בפועל. דוגמה: אם ביצע 10 אימונים והייתה הקפאה של שבוע – מזכים 3 אימונים × 40 ₪ = 120 ₪ בחיוב הבא. אם ביצע רק 8 אימונים אך הוקפא שבוע בלבד – הזיכוי מוגבל עד 3 אימונים (לא לכל ה-5). הזיכוי מתבצע כהפחתה בחודש הבא.",
        tags: ["מנוי 13", "זיכוי", "חיוב יחסי"]
      },
      {
        id: "freeze-monthly",
        title: "הקפאת מנוי חופשי חודשי",
        steps: [
          "לפתוח פרופיל משתמש",
          "לעבור ללשונית \"חברויות ורכישות\"",
          "לבחור מנוי חופשי חודשי",
          "ללחוץ על הקפאה",
          "להוסיף סיבה/תיאור, לבחור ימים → שמירה",
          "לבדוק בהיסטוריית חיובים את תאריך החיוב האחרון (אייקון עיגול ירוק עם $)",
          "לעדכן תאריך חיוב עתידי: לשונית \"פרטי הוראת קבע\" → לבחור תאריך מעודכן (תאריך קבוע + ימי הקפאה) → שמירה",
          "לאמת שב'חיובים עתידיים' התאריכים תקינים"
        ],
        note:
          "בחופשי חודשי מוסיפים את מספר ימי ההקפאה לתוקף המנוי ומעדכנים בהתאם את תאריך החיוב הקבוע. לאיתור התאריך הקבוע: לחץ על העיגול הירוק עם סימן $ → בדוק 'תשלום אחרון' בהיסטוריית חיובים והשווה מול 'חיובים עתידיים'. לאחר ביצוע ההקפאה במספר הימים המבוקש, יש להזיז את תאריך החיוב הקבוע קדימה במספר זהה של ימים: לשונית 'פרטי הוראת קבע' → בחר תאריך חיוב מעודכן (התאריך הקבוע + ימי ההקפאה) → שמירה. חזור ל'חיובים עתידיים' ואמת שהתאריכים עודכנו. דוגמה: אם בוצעה הקפאה ל-7 ימים ותאריך החיוב האחרון הוא 14 בחודש, עדכן את התאריך העתידי ל-21 בחודש. דגשים: אם היו כמה הקפאות באותו חודש – סכום את הימים; אם ההזזה חוצה סוף חודש – קבע תאריך בחודש הבא (ואם אין את היום הזה – בחר את היום האחרון בחודש); הימנע מכפל (תוקף מוארך + תאריך חיוב ישן); תמיד לאשר שסעיף 'חיובים עתידיים' משקף את ההקפאה.",
        tags: ["חופשי חודשי", "הוראת קבע", "תאריכי חיוב"]
      }
    ]
  },

  /* === נושא: אימוני ניסיון (כבר קיים) === */
  {
    id: "trial-workouts",
    title: "אימוני ניסיון",
    summary: "ניהול והרשמה לאימוני ניסיון לפי מצב הלוז",
    tags: ["קבלה", "שיווק", "לקוחות חדשים"],
    children: [
      {
        id: "trial-open-week",
        title: "אימון ניסיון בשבוע שהלוז פתוח",
        steps: [
          "לבדוק עם המתאמן באיזה סוג אימון מעוניין, יום ושעה",
          "במידה ויש מקום – דרך היומן פותחים את האימון הרלוונטי",
          "בפינה השמאלית העליונה יש אייקון של 2 סיכות 'אפשרויות העתקה' – לבחור 'לינק לרישום לניסיון'",
          "את הלינק שולחים ללקוח בוואטסאפ ואז שולחים הודעה שמורה /לינק0אימון0ניסיון"
        ],
        note:
          "ברגע שהלקוח נרשם תישלח לו הודעה אוטומטית עם כל הפרטים לגבי האימון. בנוסף, אם מישהי רוצה להירשם לאימון עם חברה – ניתן להעביר לחברה את אותו הלינק (במידה ויש מקום).",
        tags: ["לינק", "יומן", "וואטסאפ"]
      },
      {
        id: "trial-closed-week",
        title: "אימון ניסיון בימים שהלוז עדיין לא פתוח",
        steps: [
          "לבדוק עם המתאמן באיזה סוג אימון מעוניין, יום ושעה",
          "שולחים למתאמן לינק לרכישה של אימון בודד בהודעה שמורה /רכישה0ניסיון0לינק",
          "לאחר שהמתאמן עדכן שרכש – לוודא שנפתח לו פרופיל באפליקציה והכל תקין",
          "לרשום אותו ידנית לאימון הרלוונטי",
          "לשלוח הודעה שמורה /אימון0ניסיון0הודעה ולמלא את הפרטים המסומנים בקו תחתון _____ ולשלוח"
        ],
        tags: ["רכישה", "פרופיל", "רישום ידני"]
      }
    ]
  },

  /* === נושא: החלפה/ביטול אימונים === */
  {
    id: "cancel-or-swap",
    title: "החלפה/ביטול אימונים",
    summary: "ניהול ביטולים והחלפות לפי מדיניות הזמנים",
    note:
      "במידה ומתאמן רוצה לבטל אימון בטווח של 12 שעות ומעלה ממועד האימון – הביטול חופשי. ביטול של פחות מ-12 שעות נחשב \"ביטול מאוחר\" והאימון מחויב.",
    tags: ["הרשמות", "מדיניות"],
    children: [
      {
        id: "cancel-class",
        title: "ביטול אימון",
        steps: [
          "פחות מ-12 שעות למועד האימון: המתאמן יכול לבטל באפליקציה – זה יירשם כ\"ביטול מאוחר\".",
          "אם המתאמן מבקש ויתור – מאשרים רק עם סיבה מוצדקת/אישור רפואי/צו מילואים ובשיקול דעת.",
          "אפשר ליידע: אם לאחר הביטול נרשם מישהו במקומו (גם אם האימון לא היה מלא) – החיוב יבוטל; שלחו הודעה שמורה /ביטול0מאוחר.",
          "נכנסו במקומו? לעדכן בהודעה שהחיוב בוטל.",
          "ביטול החיוב בפועל: בפרופיל המתאמן → לשונית \"הרשמות\" → לפתוח \"ביטולים מאוחרים\" → לבחור את האימון הרלוונטי → אייקון המחק בצד שמאל."
        ],
        note:
          "ביטול מאוחר ייסלח במקרים חריגים בלבד (אישור מחלה/מילואים או סיבה יוצאת דופן). אם מתאמן מבטל סביב טווח ה-12 שעות – לבקש שיעדכן אותנו, ונבדוק במהלך היום אם נכנסו במקומו. למתאמנים חדשים ניתן לוותר פעם אחת תוך הדגשה שזה חריג ולפעם הבאה יחול חיוב.",
        tags: ["ביטול מאוחר", "חיוב", "חריגים"]
      },
      {
        id: "manual-swap",
        title: "החלפת אימון ידנית",
        steps: [
          "החלפה בטווח של יותר משעתיים לפני האימון המקורי: מותר לבצע ידנית.",
          "נכנסים לאימון המקורי ומבטלים את ההרשמה: לחיצה על אייקון הפח בצד שמאל → 'ביטול הרשמה'.",
          "עוברים לאימון החדש שהמתאמן ביקש → רושמים אותו לאימון.",
          "מעדכנים בוואטסאפ שההרשמה הועברה בהצלחה (שם האימון, תאריך ושעה)."
        ],
        note:
          "אם הבקשה להחלפה היא בפחות משעתיים לפני המועד המקורי אבל באימון שרוצים להחליף יש רשימת המתנה – ניתן לאשר חריג, מתוך שיקול דעת.",
        tags: ["החלפה", "שעתיים", "רשימת המתנה"]
      },
      {
        id: "auto-swap",
        title: "החלפת אימון \"אוטומטית\"",
        steps: [
          "רלוונטי רק לכרטיסיות עם יתרה > 1 אימון. לא רלוונטי למנוי 13/חופשי חודשי.",
          "החלפה בטווח של יותר משעתיים לפני המועד המקורי.",
          "שולחים למתאמן הודעה שמורה /החלפת0אימון.",
          "המתאמן משיב באיזו אימון ביטל ולאיזה אימון נרשם.",
          "נכנסים לפרופיל המתאמן → לשונית \"הרשמות\".",
          "פותחים 'אימונים עתידיים' ומוודאים שהוא רשום לאימון החדש.",
          "פותחים 'ביטולים מאוחרים' ומוחקים את הביטול שנוצר כדי שלא יירשם חיוב.",
          "מעדים בוואטסאפ שההחלפה אושרה והחיוב בוטל/לא יירשם."
        ],
        note:
          "הפעל שיקול דעת בהחרגות מתחת לשעתיים: אם ההחלפה מסייעת למלא אימון אחר/להכניס ממתינים – לעיתים עדיף לאשר.",
        tags: ["כרטיסיות", "אוטומטי", "ביטול מאוחר"]
      }
    ]
  },

  /* === ניהול יומן השיעורים === */
  {
    id: "class-schedule",
    title: "ניהול יומן השיעורים",
    summary: "ביטולי שיעור מטעם הסטודיו ושינוי מאמנת",
    note: `מינימום משתתפות כדי לא לבטל:
• קאנגו – 6
• סאונדסייקל – 5
• טרמפולינה / טרמפוליפט – 5
• ג'ים + A&B – 4
• פילאטיס מזרן / מכשירים / בר / יוגה – 3`,
    tags: ["לו״ז", "ניהול שיעורים", "מאמנות"],
    children: [
      {
        id: "studio-cancel",
        title: "ביטול אימון מטעם הסטודיו",
        steps: [
          "להיכנס לאימון הרלוונטי ולפתוח אותו.",
          "ללחוץ על האופציה \"שליחת הודעה\" – זה שולח הודעה לכל הנרשמות ולמאמנת.",
          "לבחור בשליחה דרך WhatsApp.",
          "לשלוח את הודעת הביטול לפי הפורמט המצורף (עם שם, תאריך ושעה).",
          "לאחר השליחה: לחזור לאימון וללחוץ על אייקון הפח בפינה השמאלית העליונה.",
          "לבחור \"ביטול האירוע הזה\".",
          "לבטל סימון ב\"עדכן את המשתתפים ואנשי הצוות על ביטול האירוע\".",
          "לאשר את הביטול."
        ],
        note:
          "נוסח מוצע לביטול:\n" +
          "היי [שם פרטי]\n" +
          "האימון [שם האירוע] בתאריך [תאריך] בשעה [שעה] מבוטל 🙏 כמובן שהאימון לא מחויב ♥️\n" +
          "אפשר להוסיף שעות חלופיות פנויות אם קיימות.",
        tags: ["ביטול שיעור", "הודעות", "וואטסאפ"]
      },
      {
        id: "change-coach",
        title: "שינוי מאמנת בלוז",
        steps: [
          "לפתוח את האימון הרלוונטי ביומן.",
          "ללחוץ על שם המאמנת בראש המסך – תיפתח רשימת מאמנות.",
          "לבחור את המאמנת החדשה.",
          "ללחוץ על \"שליחת הודעה\" כדי להודיע לכל הנרשמות ולמאמנת.",
          "לבחור בשליחה דרך WhatsApp ולנסח הודעת עדכון לפי הפורמט.",
          "אם מישהי מבקשת לבטל עקב ההחלפה – ניתן לאשר רק אם נותרות מספיק משתתפות לקיום האימון."
        ],
        note:
          "נוסח עדכון:\n" +
          "היי [שם פרטי]\n" +
          "עדכון קטן – [המאמנת שמחליפה] תחליף היום את [המאמנת שהוחלפה] באימון [שם האירוע] בתאריך [תאריך] בשעה [שעה]. תהנו 😊♥️",
        tags: ["החלפת מאמנת", "עדכון", "לו\"ז"]
      }
    ]
  },

  /* === ניהול תוקף כרטיסיות ומנויים === */
  {
    id: "validity-management",
    title: "ניהול תוקף כרטיסיות ומנויים",
    summary: "עדכון/הארכת תוקף כרטיסיות או מנויים במקרים מיוחדים",
    tags: ["ניהול", "לקוחות"],
    children: [
      {
        id: "extend-card",
        title: "הארכת תוקף כרטיסייה",
        steps: [
          "במידה ולמתאמן נותרו מספר אימונים בודדים והוא מבקש הארכה כדי להספיק לסיים:",
          "- לכרטיסייה של 10 אימונים → הארכה של שבוע אחד",
          "- לכרטיסייה של 20 אימונים → הארכה של שבועיים",
          "רק במקרים חריגים ובשיקול דעת ניתן להוסיף שבוע נוסף מעבר להארכה הבסיסית",
          "נכנסים לפרופיל הלקוח → לשונית \"חברויות ורכישות\"",
          "בוחרים את המסלול הרלוונטי ולוחצים על אייקון העיפרון משמאל",
          " משנים את תאריך הסיום בהתאם שומרים ומעדכנים בהודעה את המתאמן על התאריך החדש"
        ],
        note:
          "כל הארכה מעבר למה שהוגדר (שבוע / שבועיים + חריג) מחייבת עדכון יובל ולירון.",
        tags: ["תוקף", "הארכה", "מדיניות"]
      },
      {
        id: "penalty-monthly",
        title: "קנס מנוי חופשי חודשי",
        steps: [
          "במנוי חופשי חודשי יש קנס למי שמבצע 2 ביטולים מאוחרים בטווח של חודש – הקנס הוא קיצור של יומיים מתאריך סיום המנוי.",
          "נכון לעכשיו האפליקציה מודיעה על כך אך בפועל הקיצור לא מיושם אוטומטית.",
          "אם מתקבלת שאלה על קיצור – להשיב עם הודעה שמורה /קנס0חופשי0חודשי.",
          "אם הלקוח טוען שלא החסיר – לבדוק נוכחות:",
          "פרופיל הלקוח → במסלול הרלוונטי אייקון 'לוח שנה' (\"הרשמות\") → לשונית 'היסטוריית הרשמות'.",
          "אם יש אימון ללא סימון ✓ בצ'ק אין – לשאול את הלקוח אם הגיע.",
          "לא הגיע? משאירים כפי שהוא. הגיע? מסמנים ידנית, מתנצלים ומעדכנים שסידרנו.",
          "לשלוח הודעה למאמנת שלא סימנה נוכחות כדי למנוע בעיות בהמשך."
        ],
        note:
          "במנוי חופשי-חודשי, אין הגבלה על כמות האימונים ולכן 'ביטול מאוחר ראשון' נסלח. אם בתוך 30 יום מתבצע ביטול מאוחר נוסף (או אי-הגעה) – תוקף המנוי מתקצר ביומיים. הקיצור חל על התוקף בלבד ולא משנה את תאריך החיוב הקבוע, ולכן ייתכן פער של כמה ימים עד לחיוב הבא. אם לא מתבצעת הפרה נוספת במשך 30 יום מהביטול המאוחר הראשון – המונה מתאפס.",
        tags: ["קנס", "ביטול מאוחר", "חופשי חודשי"]
      }
    ]
  },

  /* === נושא: לקוח חדש (נוסף קודם) === */
  {
    id: "new-client",
    title: "לקוח חדש",
    summary: "תהליכי קליטה ורכישה ללקוח חדש (הודעות שמורות, רכישה, אפליקציה)",
    tags: ["קבלה", "לקוחות חדשים"],
    children: [
      {
        id: "first-message",
        title: "הודעה ראשונה",
        steps: [
          "לקוח שלח הודעה ראשונה? שולחים שתי הודעות ברצף:",
          "1) /הודעה0ראשונה",
          "2) /הודעה0שנייה0לוז0מחירון"
        ],
        note:
          "אם ההודעה הייתה כללית (למשל 'היי אפשר פרטים') – שולחים את שתי ההודעות וממתינים למענה. אם לצד ה'היי' נכתב גם 'אשמח להירשם לאימון ניסיון' – אחרי שתי ההודעות מגיבים להודעת הניסיון ופועלים לפי תהליך 'אימוני ניסיון'.",
        tags: ["קבלה", "הודעות שמורות"]
      },
      {
        id: "trial-card-purchase",
        title: "רכישה של כרטיסיית ניסיון",
        steps: [
          "שולחים הודעה שמורה /כרטיסיית0ניסיון",
          "המתאמן נרשם ורוכש",
          "לאחר שהמתאמן עדכן שרכש – להיכנס לפרופיל שלו בארבוקס ולוודא שהכל תקין",
          "בפרופיל: לשונית 'פרטים אישיים'",
          "לחיצה על הפלוס הכחול בפינה השמאלית התחתונה",
          "בחירה ב'שליחת מייל ראשוני מחדש'",
          "חזרה לוואטסאפ: לשלוח /הורדת0אפליקצייה0ממותגת",
          "מיד אחרי זה לשלוח /אפליקציה"
        ],
        note:
          "אם המתאמן סיים את כרטיסיית הניסיון ורוצה להמשיך – ניתן להפנות לחנות באפליקציה לרכישת מסלול רגיל.",
        tags: ["ניסיון", "חנות", "אפליקציה"]
      },
      {
        id: "purchase-plan-new-client",
        title: "רכישת מסלול לקוח חדש",
        steps: [
          "אם מעוניינים ישירות במסלול: שולחים הודעה שמורה /רכישה0דרך0הלינק",
          "המתאמן נרשם ורוכש",
          "לאחר שהמתאמן עדכן שרכש – להיכנס לפרופיל בארבוקס ולאמת שהeverything תקין",
          "בפרופיל: לשונית 'פרטים אישיים' → פלוס כחול שמאל למטה",
          "בחירה ב'שליחת מייל ראשוני מחדש'",
          "חזרה לוואטסאפ: לשלוח /הורדת0אפליקצייה0ממותגת ואז /אפליקציה"
        ],
        tags: ["רכישה", "לינק", "לקוח חדש"]
      },
      {
        id: "new-client-13-or-monthly",
        title: "לקוח חדש מנוי 13/חופשי חודשי",
        steps: [
          "לשלוח מידע רלוונטי: /מנוי 13 או /מנוי0חופשי0חודשי0מידע",
          "לבקש מהמתאמן לאשר שקרא והבין",
          "לשלוח הודעה שמורה /רכישה0דרך0הלינק"
        ],
        note:
          "הרכישה מתבצעת בפריסה יחסית עד ה-01 בכל חודש. אם הרכישה באמצע חודש – חיוב יחסי מיום הרכישה ועד ה-01 הבא, ואז החיוב המלא. במנוי 13 – גם הכמות ההתחלתית של האימונים יחסית לסכום: מחשבים סכום יחסי (למשל 520/30×מספר הימים), מחלקים ב-40 ₪ ומעגילים כלפי מעלה. דוגמות: (1) חופשי חודשי 600 ₪ נרכש ב-14 לחודש → 600/30×ימים עד 1 לחודש הבא. (2) מנוי 13 520 ₪ נרכש ב-14 לחודש → (520/30×ימים)/40 = מספר אימונים, בעיגול כלפי מעלה.",
        tags: ["מנוי 13", "חופשי חודשי", "חיוב יחסי"]
      }
    ]
  }
];

/* ==== קומפוננטת אפליקציה ==== */
export default function ARBOXTrainer() {
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [subId, setSubId] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const init = getInitialTheme();
    if (typeof document !== "undefined") applyThemeClass(init);
    return init;
  });

  // עדכון מחלקת 'dark' ושמירה
  useEffect(() => {
    applyThemeClass(theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }, [theme]);

  // נושא פעיל (ראשי)
  const active = useMemo<Topic | null>(
    () => TOPICS.find((t) => t.id === activeId) || null,
    [activeId]
  );

  // מה מציגים כרגע במודאל: נושא ראשי או תת-נושא
  const current = useMemo<SubTopic | Topic | null>(() => {
    if (!active) return null;
    if (subId && active.children) {
      return active.children.find((c) => c.id === subId) || active;
    }
    return active;
  }, [active, subId]);

  // סינון תוצאות בעמוד הראשי (כולל כותרות/סיכומים/תגיות של נושא ותתי-נושאים)
  const filtered = useMemo(() => {
    if (!query.trim()) return TOPICS;
    const q = query.trim().toLowerCase();

    const matchTopic = (t: Topic) =>
      (t.title || "").toLowerCase().includes(q) ||
      (t.summary || "").toLowerCase().includes(q) ||
      (t.tags || []).some((tag) => tag.toLowerCase().includes(q));

    const matchChild = (c: SubTopic) =>
      (c.title || "").toLowerCase().includes(q) ||
      (c.summary || "").toLowerCase().includes(q) ||
      (c.tags || []).some((tag) => tag.toLowerCase().includes(q));

    return TOPICS.filter((t) => matchTopic(t) || (t.children && t.children.some(matchChild)));
  }, [query]);

  return (
    <div dir="rtl" className="min-h-screen w-full bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur dark:bg-gray-900/80 dark:border-gray-800">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">ARBOX – מדריך הדרכה</h1>
            <span className="text-sm text-gray-500 dark:text-gray-400">· צ'ק-ליסט יומי</span>
          </div>
          <div className="flex items-center gap-3">
            <Clock />
            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === "dark" ? "light" : "dark")} />
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-4xl px-4 py-6 space-y-6">
        {/* Search */}
        <div className="flex items-center gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חפשו נושא (לדוגמה: הקפאות / ביטול / כרטיסייה)"
            className="w-full rounded-2xl border px-4 py-2 outline-none focus:ring-2 focus:ring-gray-300 dark:bg-gray-900 dark:border-gray-700 dark:placeholder-gray-400"
          />
          <button
            onClick={() => setQuery("")}
            className="rounded-2xl border px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-800 dark:border-gray-700"
          >
            ניקוי
          </button>
        </div>

        {/* Empty State */}
        {filtered.length === 0 && (
          <div className="rounded-3xl border border-dashed p-8 text-center bg-gray-50 dark:bg-gray-800 dark:border-gray-700">
            <div className="mx-auto mb-3 h-12 w-12 rounded-full border flex items-center justify-center dark:border-gray-600">
              <span className="text-xl">ℹ️</span>
            </div>
            <h2 className="text-xl font-semibold mb-1">אין נושאים להצגה כרגע</h2>
            <p className="text-gray-600 dark:text-gray-400">
              הוסיפו נושאים ל־TOPICS כדי להציג כפתורים.
            </p>
          </div>
        )}

        {/* Grid */}
        {filtered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtered.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setActiveId(t.id);
                  setSubId(null);
                }}
                className="text-right rounded-3xl border p-5 hover:shadow-sm transition group bg-white dark:bg-gray-900 dark:border-gray-700"
              >
                <div className="mb-1 text-sm text-gray-500 dark:text-gray-400">
                  {(t.tags || []).join(" · ")}
                </div>
                <div className="text-lg font-semibold group-hover:underline">
                  {t.title}
                </div>
                {t.summary && (
                  <div className="text-gray-600 dark:text-gray-300 mt-1">{t.summary}</div>
                )}
              </button>
            ))}
          </div>
        )}

        {/* ===== צ'ק-ליסט יומי ===== */}
        <DailyChecklist />

        {/* ===== צ'ק-ליסט אישי (קבוע) ===== */}
        <PersonalChecklist />
      </main>

      {/* Modal */}
      {active && (
        <div
          className="fixed inset-0 z-20 bg-black/20 dark:bg-black/40 flex items-end sm:items-center justify-center p-4"
          onClick={() => {
            setActiveId(null);
            setSubId(null);
          }}
        >
          <div
            className="w-full max-w-2xl rounded-3xl bg-white dark:bg-gray-900 shadow-lg dark:shadow-black/20 border dark:border-gray-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b dark:border-gray-800">
              <div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {subId ? "מדריך פעולה – תת-נושא" : "מדריך פעולה"}
                </div>
                <h3 className="text-xl font-bold">
                  {subId
                    ? `${active.title} · ${
                        active.children?.find((c) => c.id === subId)?.title || ""
                      }`
                    : active.title}
                </h3>
              </div>
              <button
                className="rounded-full border px-3 py-1 dark:border-gray-700 dark:hover:bg-gray-800"
                onClick={() => {
                  setActiveId(null);
                  setSubId(null);
                }}
              >
                סגור
              </button>
            </div>

            {/* רשימת תתי-כפתורים (אם יש) */}
            {active.children && !subId && (
              <div className="px-5 py-4">
                {active.summary && (
                  <p className="text-gray-700 dark:text-gray-300 mb-3">{active.summary}</p>
                )}
                {"note" in active && active.note && (
                  <div className="mb-4 p-3 rounded-xl bg-gray-50 text-sm text-gray-700 whitespace-pre-line dark:bg-gray-800 dark:text-gray-200">
                    💡 {active.note}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {active.children.map((child) => (
                    <button
                      key={child.id}
                      onClick={() => setSubId(child.id)}
                      className="text-right rounded-2xl border p-4 hover:bg-gray-50 dark:hover:bg-gray-800 dark:border-gray-700"
                    >
                      <div className="text-base font-semibold">{child.title}</div>
                      {child.summary && (
                        <div className="text-gray-600 dark:text-gray-300 mt-1">{child.summary}</div>
                      )}
                      {(child.tags && child.tags.length > 0) && (
                        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          {child.tags.join(" · ")}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* תוכן הנושא/תת-הנושא הנוכחי */}
            {current && (
              <>
                <div className="px-5 py-4 space-y-4">
                  {(subId || !active.children) && (
                    <>
                      {current.summary && (
                        <p className="text-gray-700 dark:text-gray-300">{current.summary}</p>
                      )}

                      {"videoUrl" in current && current.videoUrl && (
                        <div className="rounded-2xl overflow-hidden border dark:border-gray-800">
                          <iframe
                            className="w-full aspect-video"
                            src={current.videoUrl}
                            title={current.title}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                          />
                        </div>
                      )}

                      {current.steps && current.steps.length > 0 ? (
                        <ol className="list-decimal pr-5 space-y-2 text-gray-800 dark:text-gray-200">
                          {current.steps.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                      ) : (
                        <div className="text-gray-600 dark:text-gray-400">
                          אין עדיין שלבים לנושא זה.
                        </div>
                      )}

                      {"note" in current && current.note && (
                        <div className="mt-3 p-3 rounded-xl bg-gray-50 text-sm text-gray-700 whitespace-pre-line dark:bg-gray-800 dark:text-gray-200">
                          💡 {current.note}
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="px-5 py-4 border-t flex items-center justify-between dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {subId
                      ? "מציג תת-נושא"
                      : active.children
                      ? "בחרו תת-נושא"
                      : "טיפ: אפשר להוסיף קישורי וידאו"}
                  </div>
                  <div className="flex items-center gap-2">
                    {subId && (
                      <button
                        className="rounded-2xl border px-3 py-2 hover:bg-gray-50 text-sm dark:border-gray-700 dark:hover:bg-gray-800"
                        onClick={() => setSubId(null)}
                      >
                        חזרה
                      </button>
                    )}
                    <CopyStepsButton steps={current.steps || []} />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==== כפתור העתקת שלבים ==== */
function CopyStepsButton({ steps }: { steps: string[] }) {
  const [ok, setOk] = useState(false);
  const text = steps.length
    ? steps.map((s, i) => `${i + 1}. ${s}`).join("\n")
    : "(אין שלבים עדיין)";
  return (
    <button
      className="rounded-2xl border px-4 py-2 hover:bg-gray-50 text-sm dark:border-gray-700 dark:hover:bg-gray-800"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1200);
        } catch (e) {
          console.error(e);
        }
      }}
    >
      {ok ? "הועתק ✓" : "העתקת שלבים"}
    </button>
  );
}

/* ==== קומפוננטת צ'ק-ליסט יומי ==== */
function DailyChecklist() {
  const [state, setState] = useState<DailyState>(() => {
    const key = todayKey();
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as DailyState;
        const initial: DailyState = {};
        DAILY_CHECKS.forEach((it) => (initial[it.id] = Boolean(parsed[it.id])));
        return initial;
      } catch {}
    }
    const empty: DailyState = {};
    DAILY_CHECKS.forEach((it) => (empty[it.id] = false));
    return empty;
  });

  // שמירה אוטומטית ל-localStorage תחת מפתח היום
  useEffect(() => {
    const key = todayKey();
    localStorage.setItem(key, JSON.stringify(state));
  }, [state]);

  // איפוס אוטומטי בחצות + בדיקה כשחוזרים לטאב
  useEffect(() => {
    const scheduleReset = () => {
      const now = new Date();
      const midnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0, 0, 0, 0
      );
      const msUntilMidnight = midnight.getTime() - now.getTime();
      return setTimeout(() => {
        const empty: DailyState = {};
        DAILY_CHECKS.forEach((it) => (empty[it.id] = false));
        setState(empty);
        localStorage.removeItem(todayKey());
        // קובעים מחדש את הטיימר ללילה הבא
        timerId = scheduleReset();
      }, msUntilMidnight);
    };

    let timerId = scheduleReset();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const keyNow = todayKey();
        if (!localStorage.getItem(keyNow)) {
          const empty: DailyState = {};
          DAILY_CHECKS.forEach((it) => (empty[it.id] = false));
          setState(empty);
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      clearTimeout(timerId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const completed = Object.values(state).filter(Boolean).length;
  const total = DAILY_CHECKS.length;
  const progress = Math.round((completed / total) * 100);

  const toggle = (id: string) =>
    setState((s) => ({ ...s, [id]: !s[id] }));

  const markAll = () => {
    const next: DailyState = {};
    DAILY_CHECKS.forEach((it) => (next[it.id] = true));
    setState(next);
  };

  const clearAll = () => {
    const next: DailyState = {};
    DAILY_CHECKS.forEach((it) => (next[it.id] = false));
    setState(next);
  };

  const resetToday = () => {
    localStorage.removeItem(todayKey());
    clearAll();
  };

  return (
    <section className="rounded-3xl border bg-white p-5 dark:bg-gray-900 dark:border-gray-800">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">צ'ק-ליסט יומי</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 dark:text-gray-400">{completed}/{total} ({progress}%)</span>
          <button onClick={markAll} className="text-sm rounded-xl border px-3 py-1 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800">סמן הכול</button>
          <button onClick={clearAll} className="text-sm rounded-xl border px-3 py-1 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800">נקה הכול</button>
          <button onClick={resetToday} className="text-sm rounded-xl border px-3 py-1 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800">איפוס היום</button>
        </div>
      </div>

      {/* פס התקדמות */}
      <div className="w-full h-2 bg-gray-100 rounded-full mb-4 dark:bg-gray-800">
        <div
          className="h-2 bg-gray-400 rounded-full transition-all dark:bg-gray-600"
          style={{ width: `${progress}%` }}
          aria-label={`התקדמות ${progress}%`}
        />
      </div>

      {/* רשימת פריטים */}
      <ul className="space-y-2">
        {DAILY_CHECKS.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <label className="inline-flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={!!state[item.id]}
                onChange={() => toggle(item.id)}
                className="h-5 w-5 rounded border-gray-300 dark:border-gray-600"
              />
              <span className={`${state[item.id] ? "line-through text-gray-500 dark:text-gray-400" : "text-gray-800 dark:text-gray-100"}`}>
                {item.label}
              </span>
            </label>
          </li>
        ))}
      </ul>

      <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        * הרשימה נשמרת אוטומטית ליום הנוכחי ונאפסת אוטומטית בחצות (גם אם הדף נשאר פתוח).
      </div>
    </section>
  );
}

/* ==== קומפוננטת צ'ק-ליסט אישי (קבוע) ==== */
function PersonalChecklist() {
  const [items, setItems] = useState<CustomItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_KEY);
      return raw ? (JSON.parse(raw) as CustomItem[]) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState("");

  // שמירת שינויים
  useEffect(() => {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = () => {
    const label = input.trim();
    if (!label) return;
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setItems((prev) => [...prev, { id, label, done: false }]);
    setInput("");
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const toggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, done: !i.done } : i))
    );
  };

  const markAll = () => setItems((prev) => prev.map((i) => ({ ...i, done: true })));
  const clearAll = () => setItems((prev) => prev.map((i) => ({ ...i, done: false })));
  const removeAll = () => setItems([]);

  const completed = items.filter((i) => i.done).length;
  const total = items.length || 0;
  const progress = total ? Math.round((completed / total) * 100) : 0;

  return (
    <section className="rounded-3xl border bg-white p-5 dark:bg-gray-900 dark:border-gray-800">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">צ'ק-ליסט אישי (קבוע)</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 dark:text-gray-400">{completed}/{total} ({progress}%)</span>
          {total > 0 && (
            <>
              <button onClick={markAll} className="text-sm rounded-xl border px-3 py-1 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800">סמן הכול</button>
              <button onClick={clearAll} className="text-sm rounded-xl border px-3 py-1 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800">נקה וי</button>
              <button onClick={removeAll} className="text-sm rounded-xl border px-3 py-1 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800">מחק הכול</button>
            </>
          )}
        </div>
      </div>

      {/* הוספת פריט */}
      <div className="flex items-center gap-2 mb-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addItem()}
          placeholder="הוסיפי פריט קבוע (למשל: מעקב גבייה ל-...)"
          className="w-full rounded-2xl border px-4 py-2 outline-none focus:ring-2 focus:ring-gray-300 dark:bg-gray-900 dark:border-gray-700 dark:placeholder-gray-400"
        />
        <button
          onClick={addItem}
          className="rounded-2xl border px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-800 dark:border-gray-700"
        >
          הוספה
        </button>
      </div>

      {/* פס התקדמות */}
      <div className="w-full h-2 bg-gray-100 rounded-full mb-4 dark:bg-gray-800">
        <div
          className="h-2 bg-gray-400 rounded-full transition-all dark:bg-gray-600"
          style={{ width: `${progress}%` }}
          aria-label={`התקדמות ${progress}%`}
        />
      </div>

      {/* רשימת פריטים */}
      {items.length === 0 ? (
        <div className="text-sm text-gray-500 dark:text-gray-400">עוד לא הוספת פריטים אישיים.</div>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => toggleItem(item.id)}
                  className="h-5 w-5 rounded border-gray-300 dark:border-gray-600"
                />
                <span className={`${item.done ? "line-through text-gray-500 dark:text-gray-400" : "text-gray-800 dark:text-gray-100"}`}>
                  {item.label}
                </span>
              </label>
              <button
                onClick={() => removeItem(item.id)}
                className="text-xs rounded-xl border px-2 py-1 hover:bg-gray-50 text-red-600 border-red-200 dark:hover:bg-gray-800 dark:border-red-400/40"
                title="מחק פריט"
              >
                מחיקה
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        * הפריטים האישיים נשמרים קבוע במכשיר הזה עד שמוחקים אותם. מצב הסימון נשמר גם הוא.
      </div>
    </section>
  );
}

/* ==== קומפוננטת שעון ==== */
function Clock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="text-sm font-medium text-gray-600 dark:text-gray-300">
      {time.toLocaleTimeString("he-IL", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })}
    </div>
  );
}

/* ==== קומפוננטת טוגל מצב כהה ==== */
function ThemeToggle({ theme, onToggle }: { theme: ThemeMode; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className="rounded-2xl border px-3 py-1 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 dark:border-gray-700"
      title={theme === "dark" ? "מצב כהה פעיל – לחצו למצב בהיר" : "מצב בהיר – לחצו למצב כהה"}
    >
      {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
    </button>
  );
}
