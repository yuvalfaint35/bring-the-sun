# Bringing the Sun Back ☀️

אב־טיפוס של משחק Match-3 בעולם נורדי: מפת שלבים לאורך הנהר, ומסך ניצחון עם חצים שנכנסים למגן וחתיכת שמש שמצטרפת לשמש.

Open `index.html` to play. After the river animation, tap the current shield or press PLAY.
Bring each bear to the bottom of its column and match the target rune.
Match three or more in a row or form a 2×2 square. Free tiles stay playable during cascades.
Run `node tests/board.cjs` to check moves and scoring.
The map starts at level 8 with the first seven shields completed, as in the original design.
The browser saves best scores, sun pieces and lives locally when storage is available.
Use the pause menu or the arrow on either result to return to the map.

`levels.js` defines moves, rune type, target count and bear positions for each level.
`campaign.js` connects the river map to `board.html`, `board.js` and `board.css`.
Open `board.html#won`, `board.html#failed` or `board.html#shuffle` directly to preview the two results or an automatic shuffle without changing map progress.

## מה יש כאן

| קובץ | מה הוא |
|---|---|
| `index.html` | מפה ← PLAY ← משחק ← ניצחון או הפסד ← המשך או חזרה למפה |
| `level-map.html` | מפת השלבים לבד (חיצים במקלדת משנים שלב) |
| `victory-animation.html` | אנימציית הניצחון והחצים לבד, עם TAP TO PLAY |
| `victory-embed.html` | אנימציית הניצחון המקורית עם תוצאות השלב הנוכחי |
| `shop.html` | החנות: Starter Pack, חבילות מטבעות ובוסטרים (פטיש, חנית, שרשרת + 3 נעולים), עם חלון אישור ואנימציית קנייה. כפתור SHOP במפה מוביל אליה |
| `assets/` | כל התמונות והפונטים (מגנים, שמש וחלקיה, כפתורי ניווט, רקע הנהר, מסך הניצחון, פונט Norse) |

## איך מריצים

- **הכי פשוט:** פותחים את `index.html` בכרום. F11 למסך מלא.
- **סאונד:** צליל בסיום המשחק לאחר אינטראקציה עם הלוח.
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
