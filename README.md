# Bringing the Sun Back ☀️

אב־טיפוס של משחק Match-3 בעולם נורדי: מפת שלבים לאורך הנהר, ומסך ניצחון עם חצים שנכנסים למגן וחתיכת שמש שמצטרפת לשמש.

A Norse match-3 game prototype: a river level map and a victory sequence where arrows hit the level shield and a sun piece joins the sun.

## מה יש כאן

| קובץ | מה הוא |
|---|---|
| `index.html` | כל הזרימה: מפה ← PLAY ← ניצחון ← חצים ← BACK TO MAP |
| `level-map.html` | מפת השלבים לבד (חיצים במקלדת משנים שלב) |
| `victory-animation.html` | אנימציית הניצחון והחצים לבד, עם TAP TO PLAY |
| `shop.html` | החנות: Starter Pack, חבילות מטבעות ובוסטרים (פטיש, חנית, שרשרת + 3 נעולים), עם חלון אישור ואנימציית קנייה. כפתור SHOP במפה מוביל אליה |
| `victory-embed.html` | גרסת האנימציה ש-`index.html` טוען בתוכו (לא פותחים אותה ישירות) |
| `assets/` | כל התמונות והפונטים (מגנים, שמש וחלקיה, כפתורי ניווט, רקע הנהר, מסך הניצחון, פונט Norse) |

## איך מריצים

- **הכי פשוט:** פותחים את `index.html` בכרום. F11 למסך מלא.
- **סאונד:** מתחיל אחרי לחיצה על PLAY (דפדפנים לא מנגנים בלי לחיצה).
- **עם שרת מקומי** (אם משהו לא נטען מהדיסק): בתיקייה מריצים `python3 -m http.server` ופותחים `http://localhost:8000`.

## איך עורכים

- **להחליף תמונה:** שומרים קובץ חדש ב-`assets/` **באותו שם בדיוק** (למשל `shield_3.png`), והוא יתעדכן בכל הקבצים.
- **טקסטים, מיקומים, צבעים ותזמונים:** בתוך קובצי ה-HTML עצמם.
  - תזמוני האנימציה נמצאים ב-CSS (`animation: ... 1.6s`) ובפונקציה `showVictory()` (הסאונדים).
  - נקודות השלבים במפה נמצאות במערך `pts` ב-`level-map.html` וב-`index.html`.
- `index.html` ו-`level-map.html` מכילים את אותה מפה. שינוי במפה צריך להיעשות בשניהם.

## קישור ציבורי (GitHub Pages)

Settings ← Pages ← Source: **Deploy from a branch** ← Branch: `main` / root ← Save.
אחרי דקה הזרימה זמינה בכתובת `https://<username>.github.io/bring-the-sun/`, קישור שאפשר לשים במצגת בפיגמה.
