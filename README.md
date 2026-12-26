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

| | During the set | After the set | Over a workout |
|---|---|---|---|
| **See** | You on camera, with the working joints and their angles | Replay at ¼, ½ or full speed. Jump rep by rep | One card: time, sets × reps, seconds per rep |
| **Hear** | Rep count, short cues, and when to stop | | |
| **Learn** | Corrections drawn on your body as you go | A chart per measure, rep by rep, and what to fix | How sets compare |
| **Keep** | | Star a set to keep it as a form example | Every set saved automatically |

<p>
  <img src="docs/report.jpg" width="49%" alt="Coach report">
  <img src="docs/history.jpg" width="49%" alt="Workout card">
</p>
<sub>Shown with sample data.</sub>

---

## Exercises

| Exercise | Camera | What it checks |
|---|---|---|
| Squat | **Front-on or side-on** | Both: depth. Front-on: both knees, left/right weight split. Side-on: forward lean |
| Push-up | Side-on, on the floor, about 1 m away. Head to hips is enough | Depth, hips sagging or too high |
| EZ-bar bicep curl | Side-on | Elbow drift, swinging, dropping the weight |
| Military press | Facing | Full lockout, both arms even |
| Trap bar deadlift | Side-on | Hips rising first, knee bend, leaning back at the top |
| Trap bar shrug | Facing | Straight arms, pause at the top |
| Bench press | Side-on, at bench height. Head to hips is enough | Bar to chest, wrists over elbows, glutes on the bench |
| Romanian deadlift | Side-on | Bar close to the legs, hinge rather than squat |
| Pull-up | Facing | Chin over the bar, swinging, both arms even |
| Dip | Side-on | Depth: elbow bend at the bottom |
| Incline dumbbell press | Side-on | Depth, wrists over elbows, bench too steep |
| Cable fly | Facing | Hands coming together, elbows bending, hands level |
| Cable lateral raise | Facing | Arm height, lifting too high, leaning |
| Single-arm cable reverse fly | Facing | Reach out to the side, elbow bending |
| Straight-arm cable pulldown | Side-on | Hands to thighs, elbows bending, rocking |
| Bent over row | Side-on | Bar to belly, standing up as you pull, too upright |
| Bayesian cable curl | Side-on, one arm | Full curl, swinging, dropping the weight |
| Rope triceps pull-down | Side-on | Straight arms, elbows moving forward |
| Hanging knee raise | Side-on | Knee height, swinging, **time hanging** |

Every exercise also flags **half reps** (not counted) and **rushed reps**.

### Your strength in five numbers

| Bench | Squat | Deadlift | Pull-ups | Dips |
|---|---|---|---|---|
| Estimated one-rep max | Estimated one-rep max | Estimated one-rep max | Most in one set | Most in one set |

- At the top of the app: your best from the last **90 days**, and the change over 28
- Bench, squat and deadlift need a weight entered
- Pull-ups and dips count bodyweight sets only
- Tap a number for its history

### This period against the last

- Compare the last **7, 14, 28 or 90 days** with the same length before
- **Sets per muscle group**: 1 for a muscle the lift trains directly, ½ for one that helps ([Pelland et al.](https://sportrxiv.org/index.php/server/preprint/view/460))
- The chart is an **equal-area radar**: its filled area always equals the average of the seven corners, whatever order they are in. By Giacomo, from [xGils](https://github.com/christiangilson/xGils) (MIT)
- Tap a corner to see which lifts made it up
- **Each set:** the picture with the correction drawn on, then two columns, **Good** and **Improve**. Tap a line under Improve to see it on the picture
- **Back** is at the top of every inner screen. Swiping from the left edge does the same

### Estimated one-rep max

- Formula: Wathan (1994), `100 × weight ÷ (48.8 + 53.8 × e^(−0.075 × reps))`
- Why this one: of seven tested against real maxes, the only one that held for both squat and bench ([LeSuer et al., 1997, summarised here](https://pmc.ncbi.nlm.nih.gov/articles/PMC3761544))
- Uses sets of 10 reps or fewer with a weight entered. Not for push-ups, pull-ups, dips or shrugs
- Reads low if you stopped well short of your limit, and 9–14% low for deadlifts in that study. The trend matters more than the number

### Speed and slowdown

- After each rep you see its lifting speed as a % of your fastest rep in the set
- Reps slow down as you tire. Pick when it says "good place to stop":
  - **A bit tired:** 20% slower than your fastest rep. Suits getting stronger
  - **Very tired:** 35% slower. Suits building muscle
  - **Never:** no message
- It only means something if you try to lift fast. It is a comparison within one set, not metres per second
- In simulation, half the readings were within 2–6 points of the truth and 9 in 10 within 10–21, so it waits for two slow reps in a row
- Not for shrugs: the movement is too small

### Measure again from video (Mac only)

- Open a set and press **Measure again from video**. Every frame of its video is measured again by a much larger model (RTMW3D-L)
- Runs on the Mac's graphics chip. The video stays on the Mac. The model is a 115 MB download, once
- Shows the average gap between live and lab angles. You can switch back
- Needs a set recorded after this update

---

## Standing closer

| | |
|---|---|
| iPhone | Uses the ultra-wide front camera, fully zoomed out, where the phone has one |
| Mac | Its own camera can't zoom out. Pick your iPhone from the **Camera** list instead: big screen, wider view |
| Push-ups, bench | Your legs can be out of the picture |
| Standing lifts | Head to feet still has to fit: depth is measured from hip to ankle |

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
- Prop the device up at hip height, far enough to fit you in the outline
- Pick an exercise and tap **Start camera**
- Train. Tap **Finish set** for your report

---

## Your data

| | |
|---|---|
| Where data lives | On the device you trained on. With sync on, also in your own private GitHub repo |
| What is kept | Body tracking points, one small photo per rep, results |
| Video | Each set saves the video of you. The lines are drawn on top in replay. No sound. Never uploaded. The newest 150 are kept, plus starred sets |
| Moving between devices | Turn on sync (below). Or History → **Export backup** and **Import backup**. Videos stay on the device that filmed them |
| iPhone widget | Shows the five numbers, a ring round your latest lift, and days since your last workout. It lives in Claude: open a workout, press **Send to widget** |
| Works offline | Yes, after the first load |

---

### What needs to be in the picture

| Lift | Must be in | Can be out |
|---|---|---|
| Push-up, bench | Shoulders, hands, hips | Head, knees, feet |
| EZ-bar bicep curl, dip | Shoulders, hands, hips | Head, knees, feet |
| Military press, pull-up | Head, hands, elbows | Hips, legs, feet |
| Shrug | Head, shoulders | Everything else |
| Squat, both deadlifts | Shoulders, hips, ankles | Head, toes |

- The small figure next to each exercise shows the same thing: solid parts must be in, faint parts can be out
- Hidden on purpose in 200 simulated sets: 83% exact, against 86% with the whole body in view
- Some form checks need more. Swinging on pull-ups needs your hips, bent arms on shrugs need your hands. They are skipped when out of view
- If the camera struggles to find you, get your head in too

### A workout, step by step

1. **Weight:** filled in from where you started last time. Change it with − and +
2. **Start set**, then **Finish set**
3. Fix the reps or change the weight for the next set, then **Start set** again
4. **Finish exercise** to pick the next one, or **Finish workout**

**No camera?** Press **Type it in** and enter reps and weight. It counts towards your history and strength numbers, without video or form checks.

### Programs and today's workout

- **Home** shows what you did last and starts the program you did longest ago (of those done in the last 90 days) in one tap
- **Workouts** lists your programs: every set as reps × weight, and when you last did it
- **New program:** exercises are grouped by body part. Tap to add
- Every set has its own reps and weight. One tap fills them: **Same**, **Build up**, **Pyramid** or **Drop**
- **Start** makes a copy for today. Change anything: weights, reps, sets, order, exercises. The program stays as it was
- Start heavier or lighter than planned and the later sets move by the same amount
- After a workout, **Update** puts today's numbers into the program
- Changed the plan during a workout? **Save for today**, or **Save for today and in** the program
- Camera wrong, or no camera? **Tap your reps** under the picture, on the rest screen or under START, and the set is saved. Tap any number later to change it
- Pressed Cancel by mistake? **Undo** brings your changes back
- No program? **Start without a program**, or **Repeat** your last workout

---

### Sending a workout for tuning

- Open a workout → **Send tracking to Claude**. One file with the body points, reps and weights. Never video or photos

### Live widget

- Home → **Make the widget live**. Make a key, paste it, then send the message it gives you to Claude once
- After every change, the latest workout and the five numbers go to an unlisted page on your GitHub (a secret gist), which the widget reads
- Anyone with the page's address can see those numbers. Never sent: video, tracking points or notes
- Turn it on where you train, and on one device only unless sync is on

### Sync between phone and laptop

| | |
|---|---|
| Set up | Home → **Sync with your other devices**. Make a private repo, make a key for it, paste the key on each device |
| Sent | Reps, angles, weights, notes, programs, body tracking points |
| Never sent | Video and photos |
| When | A few seconds after a change, when you open the app, and every minute while it is open. Never while a set is being counted |
| Same set changed on both | The newest change wins |
| Deleted sets | Go from both devices. Older copies stay in the private repo's history |
| Size | About 0.1 MB per short set |
| The key | Kept in the browser. Lasts a year, then make a new one |
| iPhone | Safari and the Home Screen icon keep separate data: paste the key in each one you use |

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

Measured on 380 simulated sets, 20 per exercise, from Go. They include tracking noise, camera angles, 15–30 fps and the odd half rep.

| Exercise | Count exactly right | Within one rep |
|---|---|---|
| Military press | **100%** | 100% |
| Pull-up | **100%** | 100% |
| Incline dumbbell press | **100%** | 100% |
| Trap bar deadlift | **95%** | 100% |
| Cable fly | **95%** | 100% |
| Cable lateral raise | **95%** | 100% |
| Straight-arm cable pulldown | **95%** | 100% |
| Squat | **90%** | 100% |
| Push-up | **90%** | 100% |
| EZ-bar bicep curl | **90%** | 90% |
| Dip | **90%** | 95% |
| Rope triceps pull-down | **90%** | 100% |
| Single-arm cable reverse fly | **90%** | 100% |
| Bent over row | **90%** | 95% |
| Romanian deadlift | **85%** | 90% |
| Hanging knee raise | **80%** | 85% |
| Bench press | **75%** | 100% |
| Trap bar shrug | **65%** | 85% |
| Bayesian cable curl | **65%** | 95% |
| **All** | **88%** | 97% |

<sub>20 sets is a small sample: expect these to move by several points either way. Not yet checked against real sets. Don't rely on the shrug count: shoulders only move a few centimetres, so stand close.</sub>

### Fix a count

| Where | How |
|---|---|
| Straight after a set | **−** and **+** either side of the count |
| Any set in today's workout | Tap it, change the reps or weight, Save |
| Any older set | Open it and use **−** and **+** |
| One wrong rep | Open the set, tap the rep's number, **Delete rep**. It leaves every chart and average too |

### Setting up the camera

- Outlines show where to stand
- A figure turns green, part by part, as the camera sees what it needs
- Moving to the next exercise, it says whether the camera can stay where it is

---

## Measures, in plain English

| Measure | Meaning | Good looks like |
|---|---|---|
| Clean reps | Reps with no fault spotted | Going up |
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
| **Set** | Outlines show where to stand. 3-2-1 once everything needed is in view and you're still. Ends when you walk off, pick the device up or raise one hand. Otherwise 12 seconds after your last rep |
| **Exercise** | Tap another exercise to switch |
| **Workout** | Starts with your first rep. Ends when you tap Finish workout, or after an hour without a set |

- You can stop, and get back in, at any level:

| | Finish | Get back in |
|---|---|---|
| **Set** | **Finish set**, top left | **Carry on set** on the rest screen. Reps you add have the lines but no video |
| **Exercise** | **Finish exercise** | Pick it again, or **Back to…** |
| **Workout** | **Finish workout** | **Jump back in** on the workout or Home, for 12 hours |

- Between sets: your result, one thing to improve and a rest countdown. Nothing starts by itself: press **Start set**, raise one hand, or press **Finish workout**.
- Every set shows, on one row: reps, seconds per rep, reps deep enough, joint angle and left/right balance.
- Balance needs a front-on view: weight split between legs on squats, leading arm on presses and pull-ups. An estimate from your position over your feet, not a force plate.

---

## Where the targets come from

| Lift | Target | Source |
|---|---|---|
| Dip | Elbow 60–95° | Coaching standard: upper arm about level with the floor |
| Squat | Knee 55–90° | Parallel or deeper. Heavy back squats bottom out near 60° (Stahl et al.) |
| Trap bar deadlift | Knee 85–110° | About 98° at the start (Jo et al., 2022), 87° at one-rep max (Stahl et al.) |
| Romanian deadlift | Hip 80–110° | About 80° of hip flexion, knees softly bent (Lee et al., 2018) |
| Other lifts | Shown on each chart | Common coaching standards |
| Rep time | 2–8 s | About 0.5–8 s builds muscle equally well (Schoenfeld et al., 2015) |

---

## Limits

- **One camera means estimated angles.** A good guide, not a lab measurement. Front-on knee angles were within about 4° on simulated squats.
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
| Storage | The browser's own database (IndexedDB) |
| Hosting | GitHub Pages: every push to `main` goes live in about a minute |
| `tests/sim.js` | Simulated lifters: 3D body, virtual camera, tracking noise |
| `tests/live.py` | The live widget against a pretend GitHub |
| `tests/sync.py` | Two pretend devices and a pretend GitHub: checks edits, deletes, clashes and being offline |
| `tests/bench.py` | Runs simulated sets through the real app and scores the counting |
| `#debug` | Add to the app's address to see what the counter is thinking |

**Run the counting benchmark**

```
pip install playwright && playwright install chromium
python tests/bench.py --sets 50 --start 101
```
