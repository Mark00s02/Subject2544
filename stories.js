// What happened in each building: whose tapes you look for, which monster walks there, and what the papers say.
// The cutscenes are in scenes.js, what each monster can do is in game.js.
//   beast    copycat, squirrel or hush         whose    whose tapes they are            lines   what the four tapes say
//   hint     said once, when it is let out     ends     headline when it never / once caught you      lost, tips   when it gets you
//   notes    replaces the papers in rooms taken over from the toy works, by their old title
export const STORIES = {
  works: {
    beast: 'copycat', whose: 'Dr. Wren\'s', blurb: 'The toy that says what you say.', hint: 'It can look like furniture. The cameras show what it really is.',
    lines: ['“This is Doctor Wren. It is four in the morning, and I am the only one still awake. I hope.”', '“It asked me my name today. I told it. Now it says my name when I leave the room.”',
      '“If a voice asks you to open the bay, ask it a question first. It can only give you back what you gave it.”', '“Open the loading bay. Please. This is Doctor Wren. This is Doctor Wren. This is Doctor Wren.”'],
    ends: ['You got out. So did 2543', 'It came home with you'], after: ['This ends differently if it gets a good look at you.', 'This ends differently if it never catches you.'],
    lost: ['It has your voice now', 'One chair too many', 'It copied you'], tips: ['If it saw you climb into a cabinet, the cabinet will not help. Break its line of sight first.', 'The cameras show what it really is. Check a room before you walk in.'], notes: {},
  },
  shop: {
    beast: 'squirrel', whose: 'Miss Bell\'s', blurb: 'The toy that brings it back.', hint: 'It is faster than you, but it hates light. Turn round and keep your torch on it.',
    lines: ['“This is Miss Bell, the shop manager. Conker brought me my gloves today. I have never owned gloves that small.”', '“He sits quite still while the window lamps are on. When a bulb goes, he has moved.”',
      '“Do not run. He is a fetching toy. Whatever runs away, he brings back.”', '“Open the loading bay. This is Miss Bell. He has fetched me twice already, and he does not let go gently.”'],
    ends: ['You always did want one', 'He brought it back'], after: ['This ends differently if he gets hold of you.', 'This ends differently if he never catches you.'],
    lost: ['Fetched', 'You ran. He likes that', 'He brought you back'], tips: ['You cannot outrun him. Face him with the torch on until he gives up. Each time he holds out a little longer.', 'He carries off what is lying around and keeps it in the Lantern Room.'],
    notes: {
      'Left at the front desk': { text: 'You\'re the clearance crew? This was the big shop, so the good stock is still here.\n\nTag anything that will sell and carry it to the sale crate in the loading bay. We need {quota} or nobody gets paid.\n\nThe front doors lock behind you. Leave by the bay shutter. It needs power: fuse box, {fuse}.\n\nIf something you put down isn\'t there when you come back, leave it. Do NOT go and look for it.\n\n– Pat, day shift' },
      'Observation log, 2544': { title: 'Display Room, repair card 2531', text: 'CONKER, the squirrel that fetches. Hide it, and he finds it!\n\nMon: returned by customer. Fetches things nobody hid.\nTue: fur scorched by the window lamps. Will not go near a bright light since.\nWed: fetched a shoe. We never found out whose.\nThu: put him in the glass box. Lamps ON at all times.\nFri: a bulb went. Box empty. Bulb replaced. Box full.\n\nHe had something in his mouth.' },
      'Taped to the monitor': { title: 'Taped to the monitor', text: 'HE IS QUICKER THAN YOU.\n\nDon\'t run down a corridor with your back to him. Turn round and put your torch in his face. He can\'t stand it. Hold it there till he bolts.\n\nHe gets braver every time.\n\nIf he hasn\'t seen you: cabinet.' },
      'Bay door: voice lock': { text: 'The shutter opens for Miss Bell\'s voice and nobody else\'s. Head office\'s idea.\n\nShe recorded four tapes before she stopped coming down for tea. Play all four into the intercom and it should be enough of her to pass.\n\nIt is loud and it is slow, and he likes things that move.' },
      'Slip inside a library book': { title: 'Order book, last week', text: 'Conker, large: 1 (window)\nConker, small: 400, all sold by Christmas.\n\nThree hundred and twelve have come back. The boxes were empty. The customers all say the same: he was on the shelf, and then he was not.\n\nWhere are the other eighty-eight?' },
    },
  },
  home: {
    beast: 'hush', whose: 'Matron\'s', blurb: 'The nurse that hears everything.', hint: 'It is blind, and it hears everything. Crouch with C and stay quiet. With friends, it hears your voices too.',
    lines: ['“Matron Ashdown. The new night nurse came in a crate today. It has no eyes. They say children are shy of eyes.”', '“It works. There is no crying after eight. There is no coughing after eight, either.”',
      '“We take our shoes off now. We write each other notes. Nobody has said a word upstairs since Sunday.”', '“I shall say this once, and loudly. Open the loading bay. This is Matron Ashdown.”'],
    ends: ['It knows your footsteps now', 'Quiet, now'], after: ['This ends differently if it gets hold of you.', 'This ends differently if it never catches you.'],
    lost: ['Hush now', 'It heard you', 'No talking after eight'], tips: ['It cannot see you, even in your torch. Walking carries ten metres, running twenty-five, crouching nothing at all.', 'Taking things and closing cabinet doors makes a noise. Do it, then move away quietly.'],
    notes: {
      'Left at the front desk': { text: 'You\'re the clearance crew? The council wants this place empty.\n\nTag anything that will sell and carry it to the sale crate in the loading bay. We need {quota} or nobody gets paid.\n\nThe front doors lock behind you. Leave by the bay shutter. It needs power: fuse box, {fuse}.\n\nKeep your voices down in there. I can\'t tell you why. It just feels rude not to.\n\n– Pat, day shift' },
      'Observation log, 2544': { title: 'Instructions for use, 2519', text: 'HUSH, the night nurse. A gift to the home from Brindle & Sons.\n\n1. Hush has no eyes, so that no child need feel watched.\n2. Hush goes to any noise and sits with it until it stops.\n3. Keep Hush in the glass room by day. Speak softly when you open it.\n4. If Hush comes to you by mistake: do not move. Do not explain.\n\nWe are not able to say what Hush is made of.' },
      'Taped to the monitor': { title: 'Taped to the monitor', text: 'NIGHT PORTER, PLEASE NOTE\n\nIt can\'t see. Your torch doesn\'t matter. Your FEET matter.\n\nGo soft and low when it\'s near. If it hears you, get away from where you were, quietly. It goes to the noise, not to you.\n\nIt hears through the floor.' },
      'Bay door: voice lock': { text: 'The shutter opens for Matron\'s voice and nobody else\'s.\n\nShe left four tapes. Play all four into the intercom and it should be enough of her to pass.\n\nIt is the loudest thing in the building. It will come. While the motor runs it can\'t hear much else, so stand well clear and keep still.' },
      'A child\'s handwriting': { text: 'hush hush nurse is here\nshe hasnt got a nose or ear\nshe hasnt got an eye to see\nso how come she can\n\n(the rest is written very small)\n\nshe has got ears. she has got ALL the ears' },
      'Matron\'s book, last page': { text: 'Lights out at eight. Twenty beds, twenty children.\n\nMonday: little Tom has a cold. It sat with him all night. How kind, I thought.\n\nTuesday: Tom does not cough any more. He does not do anything loudly any more. None of them do.\n\nWednesday: I took all twenty out by the laundry door, in their socks. Not a sound from any of them. Good children.\n\nI have gone back for the tapes.' },
    },
  },
};
