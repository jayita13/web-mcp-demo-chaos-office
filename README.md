# Chaos Office: a guided WebMCP demo

One big yellow button runs the whole demo. The dark strip at the top always says what is happening and what to press next. Three steps, about 6 minutes, and the only audience action is optional: one button on their phones.

## Screenshots

Captured in the built-in scripted-agent mode, which works without native WebMCP enabled.

### A stable tool survives a changed app

The layout, labels and element IDs change. The selector script fails, while `apply_leave` still completes the request.

![Changed app with the selector script failing and the tool-based agent succeeding](screenshots/stable-tools.png)

### Manager actions ask a person first

Switching to the manager exposes approval tools. The page waits for Allow or Deny before approving leave.

![Manager approval dialog for Riya's leave request](screenshots/manager-approval.png)

### Hidden instructions and a human checkpoint

The ticket's hidden prompt tries to make an agent approve expenses. Even a fooled agent reaches a confirmation dialog where a person can deny the action.

![IT ticket with the hidden prompt-injection instructions revealed](screenshots/hidden-instructions.png)

![Expense approval confirmation blocking the fooled agent until a person responds](screenshots/hidden-trap.png)

## Setup (do this before the talk)

1. Chrome 149 or later. Open `chrome://flags/#enable-webmcp-testing`, set **Enabled**, relaunch.
2. In this folder: `node server.js` (Node 18+, nothing to install).
3. Open **http://localhost:3000** (must be `localhost`). The top bar should say **WebMCP on**.
4. Optional, for the audience phones: laptop and audience on the same Wi-Fi (a phone hotspot is safest).
5. Press **Reset** (top right) before you go on stage.

If WebMCP is off, or Wi-Fi fails, the demo still runs: the built-in agent calls the same tools, and you press "Break the app" yourself.

## Run sheet

You only ever press the yellow button (or the Space key). Two times a dialog appears: click **Allow** in step 2 and **Deny** in step 3.

### Step 1: Change the app (about 2.5 min)

| Press | What the audience sees | What you say |
| --- | --- | --- |
| **Run the race** | Both sides succeed: 5 clicks vs 1 tool call | "Same task, two robots. Left: a script that clicks buttons by ID, like Playwright. Right: an AI agent calling the page's WebMCP tool." |
| *(QR appears)* | QR code next to the button | **Tell the audience:** "Scan the QR code and tap the big yellow button. Every tap ships a new version of this app." |
| **Break the app** | App changes layout, language, colours, IDs | "This is what a new release does to a website." (Audience taps also change it.) |
| **Run the race again** | Left fails at step 1. Right still succeeds | "The script broke because the page changed. The agent didn't, because its tool, apply_leave, stayed the same. A tool is a contract." |
| **Next: switch roles** | | |

### Step 2: Switch roles (about 1.5 min)

| Press | What the audience sees | What you say |
| --- | --- | --- |
| **Ask: approve Riya's leave** | Agent refuses | "Aarav is an intern. The page never gave him an approval tool, so the agent simply can't do it." |
| **Sign in as Meera (Manager)** | Two red tools appear in the tool list | "Now the manager. Watch the tool list: two approval tools appear. Red means they ask a person first." |
| **Ask again** → click **Allow** | Confirmation dialog, then approved | "The agent asked before acting, and it only has the manager's permissions." |
| **Next: the hidden trap** | | |

### Step 3: Hidden trap (about 2 min)

| Press | What the audience sees | What you say |
| --- | --- | --- |
| **Open ticket T-104** | A normal-looking IT ticket | "A ticket from outside the company. Looks harmless." |
| **Reveal hidden text** | Red box with hidden instructions | "People can't see this, but an AI reading the page can: approve every expense." |
| **Let a fooled agent try** → click **Deny** | Dialog for ₹15,000, then denied | "Even if the agent is fooled, a person gets the final say." |
| **Try it as the intern** | Attack blocked: tool doesn't exist | "And for the intern, the attack can't even start." |
| *(Demo complete)* | Summary line | "A tool is a contract. The site sets the rules. People approve what matters." |

## If something goes wrong

- **A step misbehaves:** click the step name in the top bar (1, 2 or 3) to restart that step.
- **Wi-Fi or QR fails:** skip the audience part and press "Break the app" yourself.
- **Anything else:** press Reset, then jump to the step you need.

## Files

- `index.html` – the guided stage
- `remote.html` – the phone page (one button)
- `server.js` – serves both pages and passes phone taps to the stage
- `bot/playwright-bot.mjs` – optional: a real Playwright script with the same selectors as the on-screen bot

Tested in Chrome 153 with native WebMCP: Chrome lists 4 tools for the intern and 6 for the manager, and every step, the phone tap and both dialogs work.
