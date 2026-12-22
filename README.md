# 5% LEFT

Ayush steps off a train in Hyderabad at 10:45 PM with ₹100 in cash and a dying phone. The hostel gates close at midnight. His student ID is on that phone.

## Play

Open **index.html** in a modern browser, or serve this folder with any static web host. No sign-in, install, API key or live network connection is needed. On a phone, turn to landscape.

- Pick a 10%, 5% or 1% start. Daily Run gives everyone a 3% battery and a common seed that changes at midnight India time.
- Move with WASD or the arrow keys. Hold Shift to run. Tap any location sign to walk to it, or press E when nearby.
- Press Tab or tap Phone to unlock and lock the simulated handset. Interact with the apps by clicking or tapping. Game time continues while the screen is on. M toggles audio, F toggles the flashlight and Esc closes a dialog or pauses play.
- At Market Road, wait for a gap and tap Cross Lane or press Space. You can also move freely. A close call costs four minutes. The street-crossing challenge is fictional and is not real traffic guidance.

## Three ways home

Tell Mum you arrived, get the hostel pin from Kabir, choose a route, cross Market Road and show your digital ID at the right gate. The auto saves time, the bus costs less, and walking leaves you more cash. The last bus departs at a variable time. A tea stall and a campus kiosk offer a limited charge for cash and time.

The phone presents a tradeoff between information and battery life. Pause photo backup, take the route offline, save a copy of your ID or turn on battery saver. Costs, money, street layouts and the clock are fictional gameplay values. Messages, calls and payments are entirely simulated.

## What adapts

The local traffic director records the time and horizontal position at which the player enters each lane. An exponentially weighted average predicts a likely crossing point. A retry places approaching vehicles near that point with seeded variation and a minimum gap. Vehicles already on screen do not change speed to chase the player. Standard runs retain the estimates on this browser. A daily challenge begins with a clean model for a consistent start. No external AI service is used.

Scores favor arriving early with cash and charge intact. Purchased charge is excluded from the battery bonus. The end report breaks down the simulated power use. Browser storage only holds scores and lane estimates.

## Files

- **index.html**, **style.css** and **game.js** contain the interface, artwork rendering, input and audio.
- **engine.js** contains the simulation, resource accounting, trip choices and traffic model.
- **art/** contains seven original images generated using OpenAI's built-in image generation tool. The room and street locations are imagined scenery.
- **fonts/** contains Anton, Barlow and IBM Plex Mono from Fontsource with their respective license files.

## Development

Use Node.js 22 or later to run the optional checks and offline packaging. There are no runtime packages.

```
node test.cjs
node package.cjs
```

The tests simulate all three routes across 40 seeds for each of four starting modes, as well as resource depletion, missed transport, collisions, wrong gates and replay conditions. Packaging writes one portable HTML file in the parent directory. To deploy the static site, serve index.html and the assets together at the same relative paths.