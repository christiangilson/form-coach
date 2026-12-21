# Form Coach

**A personal lifting coach that watches you train, counts your reps and tells you how to fix your form.**

**[Open the app →](https://christiangilson.github.io/form-coach/)**

![Form Coach home screen](docs/home.jpg)

---

## How it works

![Camera → body tracking → coach → live cues, reports and progress](docs/how-it-works.svg)

- Point your phone or laptop camera at yourself
- It tracks 33 points on your body, about 30 times a second
- It counts each rep and checks your form as you move
- It coaches you live, then gives you a report when the set ends

---

## What you get

| | During the set | After the set | Over time |
|---|---|---|---|
| **See** | Your skeleton, joint angles and bar path, in camera, skeleton or 3D view | Replay at ¼, ½ or full speed. Jump rep by rep | Your best rep from two periods, overlaid |
| **Hear** | Rep count and short spoken cues | | |
| **Learn** | Corrections drawn on your body as you go | A coach report: what to fix first, why it matters, how to fix it, and a drill | Better or worse on every measure |
| **Keep** | | Star a set to keep it as a form example | Every set saved automatically |

<p>
  <img src="docs/report.jpg" width="49%" alt="Coach report">
  <img src="docs/progress.jpg" width="49%" alt="Progress comparison">
</p>
<sub>Shown with sample data.</sub>

---

## Exercises

| Exercise | Camera | What it checks |
|---|---|---|
| Squat | Side-on | Depth, forward lean |
| Push-up | Side-on, on the floor | Depth, hips sagging or too high |
| Bicep curl | Side-on | Elbow drift, swinging, dropping the weight |
| Shoulder press | Facing | Full lockout, both arms even |
| Trap bar deadlift | Side-on | Hips rising first, knee bend, leaning back at the top |
| Trap bar shrug | Facing | Straight arms, pause at the top |
| Barbell chest press | Side-on, at bench height | Bar to chest, wrists over elbows, glutes on the bench |
| Romanian deadlift | Side-on | Bar close to the legs, hinge rather than squat |
| Pull-up | Facing | Chin over the bar, swinging, both arms even |

Every exercise also flags **half reps** (not counted) and **rushed reps**.

---

## Get started

**On iPhone**
1. Open the [app link](https://christiangilson.github.io/form-coach/) in Safari
2. Tap **Share → Add to Home Screen**
3. Open it from the new icon and allow the camera

**On a laptop**
1. Open the link in Chrome
2. Click the install icon at the right of the address bar

**Then**
- Prop the device up 2–3 m away, at hip height
- Pick an exercise and tap **Start camera**
- Train. Tap **Finish set** for your report

---

## Your data

| | |
|---|---|
| Video | Never saved, never uploaded |
| Where data lives | Only on the device you trained on |
| What is kept | Body tracking points, one small photo per rep, scores |
| Moving between devices | History → **Export backup** on one, **Import backup** on the other |
| Works offline | Yes, after the first load |

---

## Measures, in plain English

| Measure | Meaning | Good looks like |
|---|---|---|
| Form score | 100 minus points for each fault in a rep | 85 or more |
| Reps with good form | Share of reps scoring 85+ | Going up |
| Range | The key joint angle at the deepest point, e.g. knee angle at the bottom of a squat | Steady, and deep enough |
| Consistency | How much that angle varies rep to rep | Small |
| Rep time | Seconds per rep | About 2–3 s |

---

## Limits

- **One camera means estimated depth.** The 3D view is a good guide, not a lab measurement.
- **It cannot see your spine.** Watch for a rounded back on deadlifts yourself.
- **Keep your body in view.** Racks and plates that block a joint will confuse it.
- **Side-on means side-on.** Turning more than about 45° away from the camera makes the readings less reliable.

---

## Coming next

- ⛳ **Golf:** swing phases, tempo, head movement and spine angle

---

## Under the hood

| Part | What it is |
|---|---|
| `index.html` | The whole app: one file, no build step |
| `sw.js` | Lets it install and work offline |
| `manifest.webmanifest` + icons | Home Screen name and icon |
| Body tracking | Google MediaPipe Pose, running in the browser |
| Storage | The browser's own database (IndexedDB) |
| Hosting | GitHub Pages: every push to `main` goes live in about a minute |
