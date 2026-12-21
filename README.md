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
| **See** | You on camera, with the working joints and their angles | Replay at ¼, ½ or full speed. Jump rep by rep | Your best rep from two periods, overlaid |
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

## How rep counting works

- **Counts body movement, not joint angles.** Each lift tracks one body-relative distance, e.g. hip height above the ankle for a squat, or hands above shoulders for a press
- **Scaled to your limb lengths.** So it works side-on or facing, near or far, and with a wobbly phone
- **Waits for you.** Counting starts once you are still in the start position, so walking in and setting up don't count
- **Adapts to you.** A rep is "go deep enough, then come most of the way back", where "enough" learns your normal range
- **Ignores tracking glitches.** One-frame jumps, the far arm or leg being guessed, left/right mix-ups, brief dropouts
- **Ignores non-reps.** Standing up from push-ups, sitting up on the bench, putting the bar down at the end
- **Flags half reps.** Much shallower than your usual and short of the lift's standard: not counted
- **Deadlifts count floor to floor.** Lift up, lower down. Putting the bar down finishes your last rep, and standing up afterwards never counts

### Accuracy

Measured on 450 simulated sets the code was never tuned on. The sets include realistic walk-ins, set-ups, tracking noise, camera angles, 15–30 fps and the odd half rep.

| Lift | Old version | Now |
|---|---|---|
| Squat | 88% | **100%** |
| Shoulder press | 72% | **96%** |
| Pull-up | 70% | **96%** |
| Bicep curl | 60% | **90%** |
| Trap bar deadlift | 10% | **88%** |
| Push-up | 82% | **86%** |
| Barbell chest press | 78% | **86%** |
| Romanian deadlift | 24% | **82%** |
| Trap bar shrug | 20% | **54%** |
| **All sets exactly right** | **56%** | **86%** |
| Within one rep | 86% | 95% |

<sub>% of sets where the count matched exactly. Shrugs are the hardest: shoulders only move a few centimetres, so stand closer (head to hips filling the frame).</sub>

**Count wrong?** Fix it in the coach report. Corrections are saved with the set and included in **Export backup**, which is the best data for tuning the counter further.

---

## Measures, in plain English

| Measure | Meaning | Good looks like |
|---|---|---|
| Form score | Depth (40) + technique (40) + speed (20), for each rep | 85 or more |
| Reps with good form | Share of reps scoring 85+ | Going up |
| Range | The key joint angle at the deepest point, e.g. knee angle at the bottom of a squat | Steady, and deep enough |
| Consistency | How much that angle varies rep to rep | Small |
| Rep time | Seconds per rep | About 2–3 s |

---

## How it compares with lab tools

| Tool | Setup | Typical joint-angle error |
|---|---|---|
| Lab markerless (Theia3D) | Several synced cameras | [About 3–4° between days](https://pmc.ncbi.nlm.nih.gov/articles/PMC12317789/) |
| OpenCap | Two or more iPhones, cloud processing | [4.5°](https://journals.plos.org/ploscompbiol/article?id=10.1371%2Fjournal.pcbi.1011462) |
| OpenCap Monocular | One phone, cloud processing | [4.8°](https://www.alphaxiv.org/abs/2603.24733) |
| **MediaPipe Pose (this app)** | One camera, live, on your device | [About 7° for legs, 10° for arms](https://arxiv.org/pdf/2611.28027) |

- These come from different studies, so compare them loosely. This app has not been tested in a lab.
- Trust changes between your own sets more than any single angle.

---

## Workouts

| Level | How it starts and ends |
|---|---|
| **Set** | 3-2-1 once you're in view and still. Saves itself 12 seconds after your last rep |
| **Exercise** | Tap another exercise to switch |
| **Workout** | Starts with your first rep. Ends when you tap Finish, or after an hour without a set |

- Between sets: your result, one thing to improve and a rest countdown. The next set starts by itself, or raise one hand to start early.
- Every set shows reps, seconds per rep ± SD, depth ± SD, left/right symmetry and form score.
- Symmetry needs a front-on view. Works for squat, shoulder press and pull-up.

## How steady is the 3D body?

| Version | Shake | Average limb error |
|---|---|---|
| Copying tracked points (old) | 2.5° | 6° |
| Live | 1.1° | 8° (runs 0.2 s behind) |
| Replay | 0.5° | 5° |

Measured on simulated lifters with `python3 tests/shake.py`.

---

## Where the targets come from

| Lift | Target | Source |
|---|---|---|
| Squat | Knee 55–90° | Parallel or deeper. Heavy back squats bottom out near 60° (Stahl et al.) |
| Trap bar deadlift | Knee 85–110° | About 98° at the start (Jo et al., 2022), 87° at one-rep max (Stahl et al.) |
| Romanian deadlift | Hip 80–110° | About 80° of hip flexion, knees softly bent (Lee et al., 2018) |
| Other lifts | Shown on each chart | Common coaching standards |
| Rep time | 2–8 s | About 0.5–8 s builds muscle equally well (Schoenfeld et al., 2015) |

---

## Limits

- **One camera means estimated depth.** The 3D body is a good guide, not a lab measurement.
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
| Body tracking | Google MediaPipe Pose, running in the browser. Uses the most accurate model (Heavy), and drops to a lighter one only if the device is too slow |
| 3D body | three.js moving a ready-made human model. About 4 MB, loaded the first time you open that view |
| Storage | The browser's own database (IndexedDB) |
| Hosting | GitHub Pages: every push to `main` goes live in about a minute |
| `tests/sim.js` | Simulated lifters: 3D body, virtual camera, tracking noise |
| `tests/bench.py` | Runs simulated sets through the real app and scores the counting |
| `#debug` | Add to the app's address to see what the counter is thinking |

**Run the counting benchmark**

```
pip install playwright && playwright install chromium
python tests/bench.py --sets 50 --start 101
```
