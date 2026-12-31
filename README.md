# Subject 2544

First-person horror game in the browser, alone or with up to five people. You are the clearance crew of an abandoned toy
works: tag what is worth money, get it into the sale crate, get out. You share the building with Copycat, a toy that
copies whatever it hears and, lately, whatever it sees. Any piece of furniture could be it.

**To play:** double-click `play.bat` (needs [Node.js](https://nodejs.org)), or run `npm install` and `npm start`.
Headphones help.

1. Tag valuables and carry them to the sale crate in the Loading Bay. You hold three at a time.
2. Turn the power on in the Stockroom (the Boiler Room in the children's home). That also lets it out.
3. Find four tapes. Their places change every game.
4. Play them into the intercom in the Loading Bay and survive until the shutter is up.
5. Outside you hear what everything fetched, and whether you made the quota. Only what is in the crate, or on somebody who
   got out, is sold.

## Three buildings

Pick one in the menu; with friends, whoever started the crew picks it.

- **The toy works,** two floors
- **The toy shop,** one floor
- **The children's home,** two floors

M takes out the floor plan: every room on both floors, you, your friends, the crate, the fuse box, the intercom, the
camera screens and the cabinets. It does not show the tapes or the monster. The game goes on while you look at it.

## With friends

**Go in with friends**, start a crew, send the link or the code. Everyone gets jobs of their own, each worth a £50 bonus:

| Job | |
|---|---|
| Electrician | the only one with the key to the fuse box |
| Archivist | the only one who can take the tapes and play them |
| Lookout | has to catch it on the cameras in three different rooms |
| Valuer | the only one who knows which three things a buyer wants |
| Porter | carries five things instead of three, and has to bring six |

Whoever is caught drops everything, watches the others for 16 seconds and wakes up in Reception. When the first one is out,
the rest have 45 seconds. The microphone is off until you turn it on. Whoever started the crew chooses how voices work:
only from people near you, fading with distance, or everybody hears everybody. Music and friends' voices have their own
volume in the settings. The game runs in the browser of whoever started the crew, so when they leave, it is over.

| Key | |
|---|---|
| W A S D, mouse | walk, look |
| Shift | run. It hears you |
| C | crouch, silent |
| E | use, read, hide |
| F | torch |
| M | floor plan |
| Tab | jobs and quota |
| V | microphone on, mute |

Cutscenes tell the story at the start, along the way and at the end. Space skips them. There are two endings: one if it
ever catches you, one if it never does.

**Tips:** the cameras in Security show what it really is. Staring at it too long annoys it. Cabinets only work if it did
not see you climb in; there are two in the Loading Bay for when the shutter goes up. The dummies move when you look away.

`npm test` checks that the map can be finished and lets simple robots play it, alone and in crews.

Files: `maps.js` the three buildings, `map.js` walls, doors and ways through them, `floorplan.js` the plan, `game.js` rules, `loot.js` valuables and prices, `net.js` online play, `voice.js` talking, `world.js` building, `light.js` lamp light, `creatures.js` monsters, `scenes.js` cutscenes,
`main.js` picture, controls and menus. After adding a model, add its measurements to `sizes.js`.
