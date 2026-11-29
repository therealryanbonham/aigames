// Version history for every game. Newest version first.
// Rules: bump the version when you publish a change to a game, and add an entry here.
// Write for kids: 4th grade reading level, short sentences, plain words, 2 to 5 bullets per version.
// Version numbers: first number = big new things, middle = new levels or features, last = small fixes.
window.GAME_LOG = {
  'adventures-in-dreamland': {
    title: 'Adventures in Dreamland', icon: '👑',
    versions: [
      { version: '1.0.1', date: '2026-11-29', changes: [
        'The name box now starts with "Dreamer". Type your own name to change it.',
        'The credits no longer name a person.',
      ] },
      { version: '1.0.0', date: '2026-11-29', changes: [
        'The first Adventures in Dreamland! You lost your crown. Find it and get home to your castle.',
        'Make friends with Sorrel the dragon, sail the sea, and visit ten magic places.',
        'Solve riddles and puzzles. Easy hints help if you get stuck.',
        'Pick Cozy or Brave play, and choose big text and colors that are easy to read.',
        'Your game saves on this device, so you can stop and come back later.',
      ] },
    ],
  },
  'geese-cat': {
    title: 'Geese Cat', icon: '🪿',
    versions: [
      { version: '2.1.0', date: '2026-11-28', changes: [
        'New Reset game button. It asks you first, so you will not erase your game by mistake.',
      ] },
      { version: '2.0.0', date: '2026-11-28', changes: [
        'Six new places to search: an autumn forest, a beach, a pond at dusk, a desert, a night with fireflies, and a candy land.',
        'New tricky levels. In one, the geese march in rows. In another, baby geese follow their parent and a kitten hides in the line. In a third, both sides of the picture match, except for one spot.',
        'Geese and cats now wear pirate hats, party hats, sunglasses and rain boots.',
        'Hens, bunnies and cats of other colors try to trick you. Look for the right color!',
        'Some levels hide up to 5 cats. Find them all to win.',
      ] },
      { version: '1.1.0', date: '2026-11-28', changes: [
        'You can earn up to 3 stars on each level.',
        'New Daily challenge and Hard mode.',
        'New kinds of geese, like swans, ducks, sleepy geese and flying geese.',
        'Foggy levels and zoom levels. Drag the picture to look around.',
      ] },
      { version: '1.0.0', date: '2026-11-27', changes: [
        'The first Geese Cat! Find the one cat hiding in the flock of geese.',
        'Every level has more geese, so it gets harder.',
        'Stuck? The Hint button shows you where to look.',
      ] },
    ],
  },
  'vault-diggers': {
    title: 'Vault Diggers', icon: '⛏',
    versions: [
      { version: '1.0.1', date: '2026-11-29', changes: [
        'The touch buttons are easier to reach on iPad and stay put.',
        'The camera keeps your digger clear of the buttons.',
        'Buttons let go when you switch apps, so nothing gets stuck.',
      ] },
      { version: '1.0.0', date: '2026-11-27', changes: [
        'The first Vault Diggers! Play with 1 to 4 friends.',
        'Dig tunnels, sneak past the guards, grab the gold and escape.',
        'There are 25 levels to play.',
      ] },
    ],
  },
  'turtle-ide': {
    title: 'Turtle Drawing', icon: '🐢',
    versions: [
      { version: '1.0.0', date: '2026-11-27', changes: [
        'The first Turtle Drawing! Tell the turtle where to walk and watch it draw.',
        'Try the lessons and examples to learn how to code.',
        'Look up any command in the word list.',
      ] },
    ],
  },
};
// "2026-11-28" -> "November 28, 2026"
window.fmtLogDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
