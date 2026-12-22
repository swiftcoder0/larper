/**
 * EXACTLY 2 handcrafted 30-second levels with escalating distractions.
 * Custom AI packs merge cleanly into either level without altering physics limits.
 */

export const DEFAULT_CUSTOM_PACK = {
  leftLabel: 'REELS',
  rightLabel: 'DEADLINE',
  day1Reels: ['REEL DEKHEGA?', 'KAKA KO PYAAR?', 'EK AUR SCROLL!', 'REEL DEKHEGA?'],
  day1Right: ['AE GARUDO UD!', 'DEADLINE HAI!', 'KAAM KAR BHAI!'],
  day2Calls: [
    { caller: 'GF CALLING...', line: 'AAO NA...' },
    { caller: 'BESTIE CALLING...', line: 'KAKA KO PYAAR?' },
    { caller: 'SQUAD CALLING...', line: 'AAO NA...' }
  ],
  day2Right: ['AE GARUDO UD!', 'DEADLINE HAI!', 'SO GAYA TOH GAYA!'],
  summary: 'Custom Hinglish meme voices loaded!'
};

export function getLevelConfig(levelNum, customPack = null) {
  const pack = { ...DEFAULT_CUSTOM_PACK, ...(customPack || {}) };

  if (levelNum === 2) {
    return {
      id: 2,
      dayBadge: 'DAY 2',
      title: 'AA JAO… CALLING!',
      timeLimit: 30.0,
      goalDistance: 100,
      // Base speed ~1.48 m/s => only ~44m without W (IMPOSSIBLE to win without W!)
      // Sprint speed ~4.55 m/s => ~22s pure sprint (leaving ~8s to ease off W during calls/alarms)
      baseSpeed: 1.48,
      sprintSpeed: 4.55,
      // Stronger constant imbalance + W multiplier
      driftBase: 0.30,
      driftSprintMult: 1.95,
      gravityGain: 0.78,
      gustSprintMult: 1.5,
      playerTorque: 2.35,
      handTorque: 2.55,
      damping: 2.35,
      // Spawn pacing
      reelSpawnInterval: 3.1,
      callSpawnInterval: 7.4,
      alarmSpawnInterval: 5.2,
      coffeeSpawnInterval: 9.0,
      // Palette tweaks (deeper sunset-to-violet intensity)
      skyTheme: 'day2',
      leftLabel: pack.leftLabel || 'GF / REELS',
      rightLabel: pack.rightLabel || 'DEADLINE',
      reels: pack.day1Reels,
      calls: pack.day2Calls,
      rightLines: pack.day2Right,
      failTitles: {
        fall_left: 'CALL & REELS NE KHEENCH LIYA!',
        fall_right: 'DEADLINE NE GIRA DIYA!',
        timeout: 'TIME UP! AAJ BHI LATE!'
      }
    };
  }

  return {
    id: 1,
    dayBadge: 'DAY 1',
    title: 'REEL DEKHEGA?',
    timeLimit: 30.0,
    goalDistance: 100,
    // Base speed ~1.72 m/s => ~51m without W (IMPOSSIBLE to win without W!)
    // Sprint speed ~4.45 m/s => ~22.5s pure sprint
    baseSpeed: 1.72,
    sprintSpeed: 4.45,
    // Always becoming imbalanced — never flat!
    driftBase: 0.25,
    driftSprintMult: 1.82,
    gravityGain: 0.68,
    gustSprintMult: 1.42,
    playerTorque: 2.4,
    handTorque: 2.6,
    damping: 2.55,
    // New Reel spawns continuously until Day 1 completes!
    reelSpawnInterval: 2.85,
    callSpawnInterval: 999,
    alarmSpawnInterval: 8.5,
    coffeeSpawnInterval: 999,
    skyTheme: 'day1',
    leftLabel: pack.leftLabel || 'REELS',
    rightLabel: pack.rightLabel || 'DEADLINE',
    reels: pack.day1Reels,
    calls: [],
    rightLines: pack.day1Right,
    failTitles: {
      fall_left: 'REEL NE KHEENCH LIYA!',
      fall_right: 'OVERCORRECT HO GAYA!',
      timeout: '30 SEC KHATAM! SPEED BADHAO!'
    }
  };
}
