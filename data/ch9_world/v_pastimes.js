/* Pastimes (src/pastimes.js): fish, the camp pot, a game of Bones at the inns, and the deeds the DM writes in his
   margins. */
(function () {
  const D = G.D;
  // ---------- what you can catch ----------
  Object.assign(D.items, {
    perch: { name: 'River Perch', type: 'loot', fish: 1, price: 6, desc: 'Striped and bony. Fine grilled.' },
    trout: { name: 'Brown Trout', type: 'loot', fish: 1, price: 12, desc: 'A good fat trout from the Vale water.' },
    eel: { name: 'Fen Eel', type: 'loot', fish: 1, eel: 1, price: 10, desc: 'Still wriggling. Good in a pie.' },
    mudcarp: { name: 'Mud Carp', type: 'loot', fish: 1, price: 6, desc: 'Tastes of the bottom of the fen, mostly.' },
    mackerel: { name: 'Mackerel', type: 'loot', fish: 1, price: 8, desc: 'Blue-green and gleaming, fresh off the tide.' },
    flounder: { name: 'Flounder', type: 'loot', fish: 1, price: 10, desc: 'Flat as a plate, both eyes on one side.' },
    char: { name: 'Frost Char', type: 'loot', fish: 1, char: 1, price: 14, desc: 'Silver and red, from the cold northern water.' },
    goldcarp: { name: 'Golden Carp', type: 'loot', fish: 1, gold: 1, price: 80, desc: 'They say it grants a wish. It grants a very good dinner.' },
    boot: { name: 'Old Boot', type: 'loot', price: 2, desc: 'Left foot. Someone is still looking for it.' }
  });
  // by region: [item, weight, how hard it fights (1 easy .. 3 hard)]
  D.catches = {
    vale: [['perch', 50, 1], ['trout', 30, 2], ['goldcarp', 3, 3], ['boot', 8, 1]],
    fen: [['eel', 40, 2], ['mudcarp', 40, 1], ['goldcarp', 3, 3], ['boot', 8, 1]],
    coast: [['mackerel', 45, 1], ['flounder', 35, 2], ['boot', 8, 1]],
    north: [['char', 70, 2], ['trout', 20, 2], ['boot', 6, 1]]
  };
  // sizes, in inches, for the Angler's Log: [smallest, largest]; most catches land near the middle, a few run big
  D.fishSize = { perch: [6, 15], trout: [9, 26], goldcarp: [12, 30], eel: [16, 44], mudcarp: [10, 28], mackerel: [10, 19], flounder: [8, 22], char: [10, 30] };
  D.fishRegion = { vale: 'in the Vale\'s rivers and ponds', fen: 'in the fens', coast: 'along the coast', north: 'in the frozen north' };
  D.fishWhere = { brackenford: 'vale', thornwood: 'vale', mill: 'vale', v_road: 'vale', mirefen: 'fen', tidemill: 'fen', saltmere: 'coast', saltpans: 'coast', wreck: 'coast',
    karrow: 'north', frostpass: 'north', falls: 'north', v_snowroad: 'north', highmoor: 'vale', ashfall: 'vale' };

  // ---------- the camp pot ----------
  // needs: { fish: n } any fish but the golden carp, or a named item; next: what it does at the start of the next fight
  D.recipes = [
    { id: 'grilled', name: 'Grilled Fish', needs: { fish: 1 }, desc: 'Next fight, everyone recovers 3 HP a turn for 3 turns.', next: [['regen', 3, 3]] },
    { id: 'stew', name: "Fisherman's Stew", needs: { fish: 2 }, desc: 'Heals everyone a third now; next fight, 4 HP a turn for 3 turns.', now: 0.34, next: [['regen', 3, 4]] },
    { id: 'eelpie', name: 'Eel Pie', needs: { eel: 1, fish: 1 }, desc: 'Next fight, everyone starts Inspired: +1d6 on their first attack.', next: [['inspired', 9, 0]] },
    { id: 'smoked', name: 'Smoked Char', needs: { char: 1 }, desc: 'Next fight, everyone starts on Guard: +4 AC for 2 turns.', next: [['guard', 2, 0]] },
    { id: 'feast', name: 'Golden Feast', needs: { goldcarp: 1 }, desc: 'Heals everyone fully now; next fight, everyone is Blessed for 3 turns.', now: 1, next: [['blessed', 3, 0]] }
  ];

  // ---------- Bones: a game of push-your-luck with one die, at the inns ----------
  // first to 20. Roll as often as you like; every roll adds to the pot, but a 1 (the skull) loses it. Hold to bank it.
  // hold: the pot a player is happy to bank (lower is more careful)
  D.bonesFolk = {
    'Old Soldier': { hold: 13, lines: ['Steady, now.', 'I have seen worse rolls lose wars.'] },
    'Merchant': { hold: 11, lines: ['A careful man keeps his coin.', 'Never chase a skull.'] },
    'Bram': { hold: 10, lines: ['House rules: no throwing the dice at people.', 'Careful does it.'] },
    'Brannoc': { hold: 20, lines: ['Again.', 'Roll it.'] },
    'Vosk Hireling': { hold: 18, lines: ['...', 'Roll.'] },
    'Sulky Sailor': { hold: 15, lines: ['Sea luck. Bad luck.', 'Fine.'] },
    'Fisher': { hold: 12, lines: ['Like waiting for a bite.', 'Patience.'] },
    'Clansman': { hold: 19, lines: ['HA! Again!', 'Faint hearts never won mead!'] },
    'Shieldmaiden': { hold: 14, lines: ['Hold the line.', 'One more.'] },
    'Off-duty Guard': { hold: 12, lines: ['Not on duty. Not responsible.', 'Easy money.'] },
    'Pot-boy': { hold: 16, lines: ['Is this allowed?', 'I am very good at this.'] },
    'Patron': { hold: 13, lines: ['Your throw.', 'Ha.'] }
  };
  D.bonesDefault = { tavern: 'Old Soldier', s_inn: 'Sulky Sailor', h_inn: 'Off-duty Guard', k_hall: 'Clansman' };

  // ---------- deeds: what the DM writes in his margins ----------
  D.deeds = [
    { id: 'noscratch', name: 'Not a Scratch', desc: 'Won a fight without anyone taking a hit.' },
    { id: 'quick', name: 'Quick Work', desc: 'Won a fight in the first round.' },
    { id: 'killer20', name: 'The Killing Twenty', desc: 'A natural 20 on the blow that dropped a foe.' },
    { id: 'overkill', name: 'Overkill', desc: 'Dealt 25 damage or more in a single blow.' },
    { id: 'lastone', name: 'Last One Standing', desc: 'Won a fight with only one of you still on their feet.' },
    { id: 'cursed', name: 'Cursed Dice', desc: 'Rolled three natural 1s in one fight. And lived.' },
    { id: 'firstcatch', name: 'First Catch', desc: 'Caught a fish.' },
    { id: 'angler', name: 'Angler', desc: 'Caught ten fish.' },
    { id: 'goldcarp', name: "The One That Didn't Get Away", desc: 'Caught the Golden Carp.' },
    { id: 'boot', name: 'Left Foot', desc: 'Fished up an old boot.' },
    { id: 'cook', name: 'Camp Cook', desc: 'Cooked a meal over the camp fire.' },
    { id: 'wellfed', name: 'Well Fed', desc: 'Cooked every dish there is.' },
    { id: 'bones', name: 'Lucky Bones', desc: 'Won a game of Bones.' },
    { id: 'bonesall', name: 'Bones Champion', desc: 'Beat five different players at Bones.' },
    { id: 'broke', name: 'Lost the Shirt', desc: 'Lost 60 gold at Bones, all told.' },
    { id: 'wander', name: 'Wanderer', desc: 'Set foot in twenty named places.' },
    { id: 'night', name: 'By Lamplight', desc: 'Walked the roads at night.' }
  ];
})();
