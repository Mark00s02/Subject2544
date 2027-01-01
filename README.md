# Subject 2544

First-person horror game in the browser, alone, with up to five people, or with up to thirty in Lockdown. You are the clearance crew of an
abandoned building: tag what is worth money, get it into the sale crate, get out. There are three buildings and a town, and each building has
its own story, its own monster and its own cutscenes.

**To play:** double-click `play.bat` (needs [Node.js](https://nodejs.org)), or run `npm install` and `npm start`.
Headphones help.

1. Tag valuables and carry them to the sale crate in the Loading Bay. You hold three at a time.
2. Turn the power on in the Stockroom (the Boiler Room in the children's home). That also lets it out. Do not put it off:
   somebody does not like people working in his dark, and after three minutes he comes to see who it is.
3. Find four tapes. Their places change every game.
4. Play them into the intercom in the Loading Bay and survive until the shutter is up.
5. Outside you hear what everything fetched, and whether you made the quota. Only what is in the crate, or on somebody who
   got out, is sold.

## Three buildings

Pick one in the menu; with friends, whoever started the crew picks it.

| Building | What lives there | How to survive it |
|---|---|---|
| **The toy works,** a factory on two floors | **Copycat** copies what it hears and what it sees. Any piece of furniture could be it. | Check a room on the cameras before you walk in: they show what it really is. Do not stare at it. |
| **The toy shop,** in a closed shopping mall, one floor | **Conker,** the squirrel that fetches. Faster than you. Carries off valuables and hoards them in the Picture House. | He cannot stand light. Keep your torch on his face until he runs. Every time, it takes a little longer. |
| **The children's home,** a big old house on two floors | **Hush,** the night nurse. Has no eyes and hears everything, also through the floor. With friends, also your voice when the microphone is on. | Crouch, and stay out of reach. Steps, taking things, cabinet doors and talking bring it to you. |

**Dr. Wren** made all three of them, and gave each a piece of himself. His notebook lies in every building. He only walks
while the power is off: he always knows where you are, opens cabinets, and is slower than you when you run. You hear him
twice before he comes. The fuse box sends him away.

**The torch** lasts three and a half minutes. It gets weak before it goes out, and a weak torch hardly bothers Conker. Switched
off, it recovers a little. Old torches lie around with good batteries in them.

M takes out the floor plan: every room on both floors, you, your friends, the crate, the fuse box, the intercom, the
camera screens and the cabinets. It does not show the tapes or the monster. The game goes on while you look at it.

## With friends

**Co-op**, host a lobby, send the link or the code. Everyone gets jobs of their own, each worth a £50 bonus:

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

## Lockdown, 1 to 30 players

**Lockdown** in the main menu. Map: Little Wrenfield, a whole town under one roof that is only used for this mode: a high street
with twelve houses you can walk through, a play hall, an arcade, a café, a toy shop, a schoolroom, a sick bay, a car park and
the Yellow Rooms.

- **Survival:** Copycat, Conker and Hush are AI hunters, two or three at once.
- **Versus:** two or three random players are the hunters. With two players, one is.

Activate the breakers to open both exits: north on Mill Lane, south on South Lane. They
take 26 seconds to open and stay open for 90: follow the green lights and run through one.

| Players | 1-5 | 6-10 | 11-15 | 16-25 | 26-30 |
|---|---|---|---|---|---|
| Breakers to activate, of 15 | 4 | 8 | 10 | 13 | 15 |

Every breaker has one minigame. Press E to start it and E again to let go; you cannot walk while you play. A mistake costs progress and hunters hear the sparks. Several survivors can work on the same breaker.

| Minigame | |
|---|---|
| Hold | hold E, faster with two or three survivors |
| Needle | Space: stop the needle in the mark |
| Code | enter the arrows in order |
| Wires | press the number of the socket in the same colour |
| Memory | watch the switches light up, then repeat with 1 to 4 |
| Voltage | A and D: keep the voltage in the mark | Hunters are released after 20 seconds. A round lasts 15 minutes at most. Voice chat is proximity, and holding B broadcasts to all survivors.

**Mannequins:** survivors have 3 lives and respawn at a random spot, at least 30 metres from every hunter where possible. Out of lives, you turn into a mannequin. You can walk around, but only while no
survivor has you in view. Hunters looking at you does not stop you. Mannequins cannot escape, talk or use anything.

**Weapons** lie around town, each with 2 to 6 uses. You carry one, and click to use it. An empty one turns up somewhere else.

| Weapon | |
|---|---|
| Taser | stuns a hunter for 4 seconds, up to 8 metres away |
| Bear trap | goes on the floor and holds the first hunter who steps in it for 6 seconds |
| Portal gun | sends a hunter to another part of town, up to 16 metres away |

A stunned hunter cannot attack, and cannot be stunned again for 4 seconds afterwards. **Spikes** lie at random places too and hurt everyone: survivors are held, limp and make noise, hunters are stunned.

**Sabotage:** a hunter who makes a catch can switch one active breaker off again (E), until the exits start opening. **Camping:** a hunter who stays at an open exit for 10 seconds cannot attack until they have moved away.

| Hunter | |
|---|---|
| Copycat | 6 second attack cooldown. Heavy and slow. E: disguise as furniture |
| Conker | 9 seconds. Fastest hunter. Torchlight stuns him for 3 seconds and turns him away |
| Hush | 7 seconds. Near blind. Noise shows through walls, but it does not tell survivors from other hunters |
| The Doctor | 8 seconds. Versus only. E: place a walking mannequin, 3 at most. Q: look through them, A and D switch, E possesses one. Stepping out or catching uses it up |

Every hunter has a 25% chance to be the Doctor in a game with 2 hunters, 15% with 3. There is never more than one. His mannequins walk
even while you watch them; players who became mannequins cannot.

Hunters see in the dark, and grab with a click. E opens a cabinet, but only one they saw a survivor enter. They can sprint for 13 seconds, twice as long as survivors. A catch
empties their stamina and starts their attack cooldown. The host's
computer runs the game: for full lobbies use a fast one with at least 5 Mbit/s upload.

| Key | |
|---|---|
| W A S D, mouse | walk, look |
| Shift | run. It hears you |
| C | tap to crouch, silent; tap again or run to get up |
| E | use, read, hide |
| Click | weapon; grab as a hunter |
| F | torch |
| M | floor plan |
| Tab | jobs and quota |
| V | microphone on, mute |
| B | hold to broadcast, like a walkie-talkie: every survivor hears you, wherever they are. Hunters do not, not even Hush standing next to you. Also works while muted |
| Esc | pause, settings, back to the main menu |

Cutscenes tell the story at the start, along the way and at the end. Space skips them. There are two endings: one if it
ever catches you, one if it never does.

With friends and your microphone on, Hush comes when you talk near it. The game only checks whether you are talking; nothing is recorded. Mute (V) and it hears nothing.

**Tips:** cabinets only work if it did
not see you climb in; there are two in the Loading Bay for when the shutter goes up. The dummies move when you look away.

`npm test` checks that the map can be finished and lets simple robots play it, alone and in crews, and plays Lockdown with 30 pretend players. `node test-crowd.js 1/4` to `4/4` run its parts side by side.

Files: `maps.js` the three buildings, `town.js` the town, `crowd.js` the rules of Lockdown, `arms.js` its weapons and traps, `breakers.js` the minigames, `stories.js` their stories and texts, `map.js` walls, doors and ways through them, `floorplan.js` the plan, `game.js` rules, `loot.js` valuables and prices, `net.js` online play, `voice.js` talking, `world.js` building, `light.js` lamp light, `creatures.js` monsters, `scenes.js` cutscenes,
`main.js` picture, controls and menus. After adding a model, add its measurements to `sizes.js`.
