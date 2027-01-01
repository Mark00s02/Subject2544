# Subject 2544

First-person horror game in the browser, alone, with up to five people, or with up to thirty in the big game. You are the clearance crew of an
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

## The big game, up to 30 people

**Big game, up to 30** opens a crew for Little Wrenfield, a whole town under one roof that is only used for this: a high
street with twelve houses you can walk through, an indoor play hall, an arcade, a café, a toy shop, a schoolroom, a sick bay,
a car park and the Yellow Rooms, which nobody remembers building. Whoever started the crew picks one of two games, each with
two or three monsters:

- **All monsters:** the computer plays Copycat, Conker and Hush, all loose at once. Also works alone.
- **Players are monsters:** two or three of you, picked at random, are the monsters. With only two people, one is.

Nine breakers hang around the town. Hold E at one to switch it on; up to three people at once are quicker. Five of them open
the way out at the north end of Mill Lane, for 90 seconds. Caught three times, and you stay. The monsters are let loose after
20 seconds, and after 15 minutes it is over. Voices only come from people near you.

| You are | |
|---|---|
| Copycat | E turns you into a piece of furniture. Click or E grabs |
| Conker | the fastest. A torch in the face stuns you for three seconds |
| Hush | nearly blind, but every noise lights up, also through walls |

Monsters see in the dark, can look into cabinets, and have to rest for four seconds after a catch. They cannot use the way out.
Everybody's game runs through the computer of whoever started the crew: with 30 people pick somebody with a fast computer and
an upload of at least 5 Mbit/s.

| Key | |
|---|---|
| W A S D, mouse | walk, look |
| Shift | run. It hears you |
| C | tap to crouch, silent; tap again or run to get up |
| E | use, read, hide |
| F | torch |
| M | floor plan |
| Tab | jobs and quota |
| V | microphone on, mute |
| Esc | pause, settings, back to the main menu |

Cutscenes tell the story at the start, along the way and at the end. Space skips them. There are two endings: one if it
ever catches you, one if it never does.

With friends and your microphone on, Hush comes when you talk near it. The game only checks whether you are talking; nothing is recorded. Mute (V) and it hears nothing.

**Tips:** cabinets only work if it did
not see you climb in; there are two in the Loading Bay for when the shutter goes up. The dummies move when you look away.

`npm test` checks that the map can be finished and lets simple robots play it, alone and in crews, and plays the big game with 30 pretend players.

Files: `maps.js` the three buildings, `town.js` the town, `crowd.js` the rules of the big game, `stories.js` their stories and texts, `map.js` walls, doors and ways through them, `floorplan.js` the plan, `game.js` rules, `loot.js` valuables and prices, `net.js` online play, `voice.js` talking, `world.js` building, `light.js` lamp light, `creatures.js` monsters, `scenes.js` cutscenes,
`main.js` picture, controls and menus. After adding a model, add its measurements to `sizes.js`.
