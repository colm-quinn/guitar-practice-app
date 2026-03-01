import { useState, useEffect, useRef, useCallback } from "react";

// ─── Chord Library ───────────────────────────────────────────────────────────
// Each chord: strings [E A D G B e] from low to high
//   fret number (0=open, -1=muted, 1-12=fret)
//   finger number (0=open, -1=muted, 1=index, 2=middle, 3=ring, 4=pinky, T=thumb)
//   barreInfo: optional { fret, fromString, toString } for barre notation

const CHORD_DB = {
  G:       { frets: [3,2,0,0,0,3],  fingers: [2,1,0,0,0,3],   baseFret: 1, label: "G" },
  C:       { frets: ["-",3,2,0,1,0], fingers: ["-",3,2,0,1,0], baseFret: 1, label: "C" },
  D:       { frets: ["-","-",0,2,3,2], fingers: ["-","-",0,1,3,2], baseFret: 1, label: "D" },
  E:       { frets: [0,2,2,1,0,0],  fingers: [0,2,3,1,0,0],   baseFret: 1, label: "E" },
  Em:      { frets: [0,2,2,0,0,0],  fingers: [0,2,3,0,0,0],   baseFret: 1, label: "Em" },
  Am:      { frets: ["-",0,2,2,1,0], fingers: ["-",0,2,3,1,0], baseFret: 1, label: "Am" },
  A:       { frets: ["-",0,2,2,2,0], fingers: ["-",0,1,2,3,0], baseFret: 1, label: "A" },
  A7:      { frets: ["-",0,2,0,2,0], fingers: ["-",0,2,0,3,0], baseFret: 1, label: "A7" },
  "A7sus4":{ frets: ["-",0,2,0,3,0], fingers: ["-",0,1,0,3,0], baseFret: 1, label: "A7sus4" },
  "A5":    { frets: ["-",0,2,2,"-","-"], fingers: ["-",0,1,3,"-","-"], baseFret: 1, label: "A5" },
  "F#m":   { frets: [2,4,4,2,2,2],  fingers: ["B",3,4,"B","B","B"], baseFret: 1, barre: { fret: 2, from: 0, to: 5 }, label: "F#m" },
  "F#":    { frets: [2,4,4,3,2,2],  fingers: ["B",3,4,2,"B","B"], baseFret: 1, barre: { fret: 2, from: 0, to: 5 }, label: "F#" },
  F:       { frets: [1,3,3,2,1,1],  fingers: ["B",3,4,2,"B","B"], baseFret: 1, barre: { fret: 1, from: 0, to: 5 }, label: "F" },
  Dm:      { frets: ["-","-",0,2,3,1], fingers: ["-","-",0,2,3,1], baseFret: 1, label: "Dm" },
  Bm:      { frets: ["-",2,4,4,3,2], fingers: ["-","B",3,4,2,"B"], baseFret: 1, barre: { fret: 2, from: 1, to: 5 }, label: "Bm" },
  B:       { frets: ["-",2,4,4,4,2], fingers: ["-","B",2,3,4,"B"], baseFret: 1, barre: { fret: 2, from: 1, to: 5 }, label: "B" },
  Bb:      { frets: ["-",1,3,3,3,1], fingers: ["-","B",2,3,4,"B"], baseFret: 1, barre: { fret: 1, from: 1, to: 5 }, label: "Bb" },
  Ab:      { frets: [4,6,6,5,4,4],  fingers: ["B",3,4,2,"B","B"], baseFret: 4, barre: { fret: 4, from: 0, to: 5 }, label: "Ab" },
  Eb:      { frets: ["-","-",1,3,4,3], fingers: ["-","-",1,2,4,3], baseFret: 1, label: "Eb" },
  D7:      { frets: ["-","-",0,2,1,2], fingers: ["-","-",0,2,1,3], baseFret: 1, label: "D7" },
  E7:      { frets: [0,2,0,1,0,0],  fingers: [0,2,0,1,0,0],   baseFret: 1, label: "E7" },
  "E5":    { frets: [0,2,2,"-","-","-"], fingers: [0,1,3,"-","-","-"], baseFret: 1, label: "E5" },
  "D6add9":{ frets: ["-","-",0,2,0,2], fingers: ["-","-",0,1,0,2], baseFret: 1, label: "D6add9" },
  "G#+":   { frets: ["-","-",1,0,0,1], fingers: ["-","-",1,0,0,2], baseFret: 1, label: "G#+" },
  "C/G":   { frets: [3,3,2,0,1,0], fingers: [3,4,2,0,1,0], baseFret: 1, label: "C/G" },
  "D/F#":  { frets: [2,"-",0,2,3,2], fingers: ["T","-",0,1,3,2], baseFret: 1, label: "D/F#" },
};

// Note frequencies for chord strum synthesis
const NOTE_FREQS = {
  E2:82.41,F2:87.31,"F#2":92.50,G2:98.00,"G#2":103.83,A2:110.00,"A#2":116.54,Bb2:116.54,B2:123.47,
  C3:130.81,"C#3":138.59,D3:146.83,"D#3":155.56,Eb3:155.56,E3:164.81,F3:174.61,"F#3":185.00,G3:196.00,"G#3":207.65,A3:220.00,"A#3":233.08,Bb3:233.08,B3:246.94,
  C4:261.63,"C#4":277.18,D4:293.66,"D#4":311.13,Eb4:311.13,E4:329.63,F4:349.23,"F#4":369.99,G4:392.00,"G#4":415.30,A4:440.00,"A#4":466.16,Bb4:466.16,B4:493.88,
  C5:523.25,"C#5":554.37,D5:587.33,"D#5":622.25,E5:659.26,F5:698.46,"F#5":739.99,G5:783.99
};

// Open string notes for computing chord voicings
const OPEN_STRINGS = ["E2","A2","D3","G3","B3","E4"];
const ALL_NOTES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];

function getChordFrequencies(chordName) {
  const chord = CHORD_DB[chordName];
  if (!chord) return [];
  const freqs = [];
  for (let s = 0; s < 6; s++) {
    const fret = chord.frets[s];
    if (fret === "-" || fret === -1) continue;
    const openNote = OPEN_STRINGS[s];
    const baseName = openNote.replace(/\d/, "");
    const octave = parseInt(openNote.match(/\d/)[0]);
    const baseIdx = ALL_NOTES.indexOf(baseName);
    const newIdx = (baseIdx + fret) % 12;
    const newOctave = octave + Math.floor((baseIdx + fret) / 12);
    const noteName = ALL_NOTES[newIdx] + newOctave;
    if (NOTE_FREQS[noteName]) freqs.push(NOTE_FREQS[noteName]);
  }
  return freqs;
}

// ─── Lesson & Song Data ──────────────────────────────────────────────────────

const LESSONS = {
  beginner: [
    {
      id: "b1", title: "The G-C-D Progression",
      description: "The most played progression in pop & rock. Learn these 3 chords and you can play hundreds of songs.",
      tempo: 60, hasDrumTrack: true, drumPattern: "rock-basic", duration: 10,
      tips: ["Keep fingers arched", "Strum from the wrist", "Anchor your ring finger when switching G→C"],
      chordNames: ["G", "C", "D"],
      famousSongs: [
        "Sweet Home Alabama — Lynyrd Skynyrd",
        "Wonderful Tonight — Eric Clapton",
        "Bad Moon Rising — CCR",
        "Twist and Shout — The Beatles",
        "Brown Eyed Girl — Van Morrison",
      ],
      tab: [
        "  G           C           D",
        "e|---3---    ---0---    ---2---",
        "B|---0---    ---1---    ---3---",
        "G|---0---    ---0---    ---2---",
        "D|---0---    ---2---    ---0---",
        "A|---2---    ---3---    -------",
        "E|---3---    -------    -------",
        "   3 2        3 2 1      1 3 2   ← fingers",
        "",
        "Progression: | G  | G  | C  | D  | (repeat)",
      ],
      videoLinks: [
        { label: "JustinGuitar: G, C, D Chords", url: "https://www.justinguitar.com/modules/beginner-3-g-c-technique" },
        { label: "Marty Music: G C D for Beginners", url: "https://www.youtube.com/results?search_query=marty+music+G+C+D+chord+lesson+beginner" },
      ],
    },
    {
      id: "b2", title: "The Em-G-D-C Progression",
      description: "The 'emotional' progression — huge in rock, indie, and pop ballads. Em adds a minor feel.",
      tempo: 65, hasDrumTrack: true, drumPattern: "rock-basic", duration: 10,
      tips: ["Em is the easiest chord — start there", "Practice G→Em transitions (lift 2 fingers)"],
      chordNames: ["Em", "G", "D", "C"],
      famousSongs: [
        "Wish You Were Here — Pink Floyd",
        "Zombie — The Cranberries",
        "Radioactive — Imagine Dragons",
        "Save Tonight — Eagle-Eye Cherry",
        "Hey Ya! — OutKast (verse)",
      ],
      tab: [
        "  Em          G           D           C",
        "e|---0---    ---3---    ---2---    ---0---",
        "B|---0---    ---0---    ---3---    ---1---",
        "G|---0---    ---0---    ---2---    ---0---",
        "D|---2---    ---0---    ---0---    ---2---",
        "A|---2---    ---2---    -------    ---3---",
        "E|---0---    ---3---    -------    -------",
        "   2 3        3 2        1 3 2      3 2 1  ← fingers",
        "",
        "Progression: | Em | G  | D  | C  | (repeat)",
      ],
      videoLinks: [
        { label: "JustinGuitar: E & Em Chords", url: "https://www.justinguitar.com/guitar-lessons/the-e-minor-chord-b1-302" },
        { label: "Andy Guitar: 4 Chord Songs", url: "https://www.youtube.com/results?search_query=andy+guitar+4+chord+songs+em+g+d+c" },
      ],
    },
    {
      id: "b3", title: "The G-D-Am-C Progression",
      description: "The 'pop progression' (I-V-vi-IV in G). Used in more hit songs than any other chord pattern.",
      tempo: 70, hasDrumTrack: true, drumPattern: "pop", duration: 10,
      tips: ["Am is just like E but shifted down one string", "Count: 1-and-2-and-3-and-4-and"],
      chordNames: ["G", "D", "Am", "C"],
      famousSongs: [
        "Let It Be — The Beatles",
        "No Woman No Cry — Bob Marley",
        "Someone Like You — Adele (capo'd)",
        "With or Without You — U2 (capo'd)",
        "When I Come Around — Green Day",
      ],
      tab: [
        "  G           D           Am          C",
        "e|---3---    ---2---    ---0---    ---0---",
        "B|---0---    ---3---    ---1---    ---1---",
        "G|---0---    ---2---    ---2---    ---0---",
        "D|---0---    ---0---    ---2---    ---2---",
        "A|---2---    -------    ---0---    ---3---",
        "E|---3---    -------    -------    -------",
        "   3 2        1 3 2      1 2 3      3 2 1  ← fingers",
        "",
        "Strum: ↓   ↓ ↑   ↑ ↓ ↑  (for each chord)",
        "       1   2 + . + 4 +",
      ],
      videoLinks: [
        { label: "JustinGuitar: Strumming Patterns", url: "https://www.justinguitar.com/guitar-lessons/the-strumming-pattern-b1-404" },
        { label: "Marty Music: 4-Chord Pop Songs", url: "https://www.youtube.com/results?search_query=marty+music+G+D+Am+C+pop+songs+guitar" },
      ],
    },
    {
      id: "b4", title: "The A-D-E Progression",
      description: "The rock & country backbone (I-IV-V in A). Three chords that power classic rock and 12-bar blues.",
      tempo: 75, hasDrumTrack: true, drumPattern: "rock-basic", duration: 10,
      tips: ["A, D, E all share the same finger shape — just shifted", "Strum from the correct bass string for each chord"],
      chordNames: ["A", "D", "E"],
      famousSongs: [
        "Wild Thing — The Troggs",
        "Three Little Birds — Bob Marley",
        "La Bamba — Ritchie Valens",
        "Hound Dog — Elvis Presley",
        "What I Got — Sublime",
      ],
      tab: [
        "  A           D           E",
        "e|---0---    ---2---    ---0---",
        "B|---2---    ---3---    ---0---",
        "G|---2---    ---2---    ---1---",
        "D|---2---    ---0---    ---2---",
        "A|---0---    -------    ---2---",
        "E|-------    -------    ---0---",
        "   1 2 3      1 3 2      1 2 3  ← fingers",
        "",
        "12-bar blues: | A A A A | D D A A | E D A E |",
      ],
      videoLinks: [
        { label: "JustinGuitar: A, D, E Chords", url: "https://www.justinguitar.com/modules/beginner-3-g-c-technique" },
        { label: "Marty Music: A D E Rock Songs", url: "https://www.youtube.com/results?search_query=marty+music+A+D+E+chord+progression+beginner" },
      ],
    },
    {
      id: "b5", title: "Power Chords & Riffs",
      description: "Two-finger shapes used in rock and punk. Move up and down the neck to play any key.",
      tempo: 80, hasDrumTrack: true, drumPattern: "punk", duration: 8,
      tips: ["Mute unused strings with your index finger", "Use downstrokes only at first"],
      chordNames: ["A5", "E5"],
      famousSongs: [
        "Smoke on the Water — Deep Purple",
        "Seven Nation Army — The White Stripes",
        "Smells Like Teen Spirit — Nirvana",
        "Iron Man — Black Sabbath",
        "You Really Got Me — The Kinks",
      ],
      tab: [
        "  A5 shape      E5 shape      Riff: move it!",
        "e|--------    e|--------    e|-----------------",
        "B|--------    B|--------    B|-----------------",
        "G|--------    G|--------    G|-----------------",
        "D|---2---     D|--------    D|---2---2---5---2-",
        "A|---0---     A|---2---     A|---0---0---3---0-",
        "E|--------    E|---0---     E|-----------------",
        "   1              1 3          1       1 3   1  ← fingers",
      ],
      videoLinks: [
        { label: "JustinGuitar: Power Chords", url: "https://www.justinguitar.com/modules/rock-power-chords-techniques-for-beginners" },
        { label: "Marty Music: Power Chords", url: "https://www.youtube.com/results?search_query=marty+music+power+chords+beginner" },
      ],
    },
    {
      id: "b6", title: "Finger Exercises & Reading TAB",
      description: "Build finger independence with chromatic exercises, and learn to read guitar tablature.",
      tempo: 50, hasDrumTrack: false, drumPattern: null, duration: 8,
      tips: ["Use all four fingers — one per fret", "Tab: numbers = frets, lines = strings", "Stay relaxed, no tension"],
      chordNames: [],
      famousSongs: [],
      tab: [
        "Chromatic exercise — one finger per fret:",
        "e|---------------------------1-2-3-4-",
        "B|---------------------1-2-3-4-------",
        "G|-----------------1-2-3-4-----------",
        "D|-------------1-2-3-4---------------",
        "A|---------1-2-3-4-------------------",
        "E|---1-2-3-4-------------------------",
        "     1 2 3 4  (repeat across strings)",
        "",
        "Simple melody in G major:",
        "e|---3---0---0---------0---3---",
        "B|-------------3---3-----------",
      ],
      videoLinks: [
        { label: "JustinGuitar: Finger Stretches", url: "https://www.justinguitar.com/guitar-lessons/beginner-finger-stretches-b1-401" },
        { label: "JustinGuitar: How to Read TAB", url: "https://www.justinguitar.com/guitar-lessons/how-to-read-guitar-tab-b1-405" },
      ],
    },
  ],
  intermediate: [
    {
      id: "i1", title: "Barre Chords: F & Bm",
      description: "Build hand strength for full barre chords across the neck.",
      tempo: 65, hasDrumTrack: true, drumPattern: "rock-basic", duration: 10,
      tips: ["Roll your index finger slightly", "Use arm weight, not just finger pressure"],
      chordNames: ["F", "Bm"],
      famousSongs: [],
      tab: [
        "  F (1st fret barre)    Bm (2nd fret barre)",
        "e|---1--- [B]         e|---2--- [B]",
        "B|---1--- [B]         B|---3--- [2]",
        "G|---2--- [2]         G|---4--- [3]",
        "D|---3--- [3]         D|---4--- [4]",
        "A|---3--- [4]         A|---2--- [B]",
        "E|---1--- [B]         E|-------",
        "  B=barre w/ index      B=barre w/ index",
      ],
      videoLinks: [
        { label: "JustinGuitar: The Dreaded F Chord", url: "https://www.justinguitar.com/guitar-lessons/the-dreaded-f-chord-bc-161" },
        { label: "JustinGuitar: Easy Barre Chords", url: "https://www.justinguitar.com/guitar-lessons/easy-barre-chords-for-beginners-bg-2303" },
      ],
    },
    {
      id: "i2", title: "Pentatonic Scale Shapes",
      description: "Learn all 5 positions of the minor pentatonic — the backbone of rock soloing.",
      tempo: 80, hasDrumTrack: true, drumPattern: "blues-shuffle", duration: 10,
      tips: ["Start with shape 1 in Am", "Use alternate picking throughout"],
      chordNames: ["Am"],
      famousSongs: [],
      tab: [
        "Am Pentatonic - Shape 1 (5th pos):",
        "e|---5---8---               ↓ ↑ ↓ ↑",
        "B|---5---8---",
        "G|---5---7---",
        "D|---5---7---",
        "A|---5---7---",
        "E|---5---8---",
        "     1   4   ← fingers (index, pinky)",
      ],
      videoLinks: [
        { label: "JustinGuitar: Minor Pentatonic Scale", url: "https://www.justinguitar.com/modules/minor-pentatonic-scale" },
        { label: "Paul Davids: Pentatonic Roadmap", url: "https://www.youtube.com/results?search_query=paul+davids+pentatonic+scale+shapes" },
      ],
    },
    {
      id: "i3", title: "Blues Shuffle Rhythm",
      description: "Classic 12-bar blues shuffle pattern with swing feel.",
      tempo: 100, hasDrumTrack: true, drumPattern: "blues-shuffle", duration: 8,
      tips: ["Swing the eighth notes", "Palm mute the low strings lightly"],
      chordNames: ["A", "D", "E"],
      famousSongs: [],
      tab: [
        "Blues shuffle on A (swing feel):",
        "e|----------------------------",
        "B|----------------------------",
        "G|----------------------------",
        "D|---2---2---4---4---2---2----",
        "A|---0---0---0---0---0---0----",
        "E|----------------------------",
        "     1       3       1         ← fingers",
        "  Repeat: A(4) | D(2) | A(2) | E(1) | D(1) bars",
      ],
      videoLinks: [
        { label: "JustinGuitar: 12-Bar Shuffle", url: "https://www.justinguitar.com/guitar-lessons/12-bar-shuffle-riff-bg-1306" },
        { label: "JustinGuitar: Shuffle Picking", url: "https://www.justinguitar.com/guitar-lessons/12-bar-shuffle-picking-techniques-bl-202" },
      ],
    },
    {
      id: "i4", title: "Hammer-Ons & Pull-Offs",
      description: "Legato techniques for smooth, flowing lines.",
      tempo: 75, hasDrumTrack: false, drumPattern: null, duration: 8,
      tips: ["Hammer hard and precise", "Pull slightly downward, don't just lift"],
      chordNames: [],
      famousSongs: [],
      tab: [
        "Hammer-on exercise (h = hammer):",
        "e|---5h8---5h8---5h8---5h8---",
        "B|---5h8---5h8---------------",
        "G|---5h7---5h7---------------",
        "     1 4   1 4   1 4   1 4    ← fingers",
        "",
        "Pull-off exercise (p = pull):",
        "e|---8p5---8p5---8p5---8p5---",
        "B|---8p5---8p5---------------",
        "     4 1   4 1   4 1          ← fingers",
      ],
      videoLinks: [
        { label: "JustinGuitar: Legato Primer", url: "https://www.justinguitar.com/modules/legato-primer" },
        { label: "JustinGuitar: Hammer-Ons", url: "https://www.justinguitar.com/guitar-lessons/legato-1-hammer-ons-lp-001" },
      ],
    },
    {
      id: "i5", title: "Fingerpicking Patterns",
      description: "Travis picking and arpeggiated patterns for acoustic songs.",
      tempo: 70, hasDrumTrack: false, drumPattern: null, duration: 10,
      tips: ["Thumb handles bass strings", "Assign one finger per treble string"],
      chordNames: ["C", "G"],
      famousSongs: [],
      tab: [
        "Travis pick on C (T=thumb, i/m/r=fingers):",
        "e|-------0-------0-------0-------0---",
        "B|-----1---1---1---1---1---1---1---1-",
        "G|---0-------0-------0-------0-------",
        "D|---------2-----------2-------------",
        "A|---3-----------3-----------3-------",
        "   T   r i m T i r   T   r i m T i r",
      ],
      videoLinks: [
        { label: "JustinGuitar: Travis Picking", url: "https://www.justinguitar.com/guitar-lessons/basic-travis-picking-fo-108" },
        { label: "JustinGuitar: Fingerstyle Patterns", url: "https://www.justinguitar.com/guitar-lessons/folk-fingerstyle-patterns-part-1-fo-101" },
      ],
    },
    {
      id: "i6", title: "Bending & Vibrato",
      description: "Expressive techniques: whole-step bends, half-step bends, and controlled vibrato.",
      tempo: 85, hasDrumTrack: true, drumPattern: "rock-basic", duration: 8,
      tips: ["Use multiple fingers to support the bend", "Match pitch to the target note"],
      chordNames: [],
      famousSongs: [],
      tab: [
        "Whole-step bend (b = bend, r = release):",
        "e|---8b10---8b10r8---5b7---5b7r5---",
        "B|----------------------------------",
        "     3         3       1       1    ← fingers",
        "  (support w/ fingers 1&2 behind)",
        "",
        "Vibrato (~): hold note & oscillate",
        "e|---8~~~---5~~~---8~~~---",
      ],
      videoLinks: [
        { label: "JustinGuitar: String Bending", url: "https://www.justinguitar.com/guitar-lessons/string-bending-technique-te-106" },
        { label: "JustinGuitar: Bending & Vibrato", url: "https://www.justinguitar.com/guitar-lessons/string-bending-vibrato-te-107" },
      ],
    },
  ],
};

const SONGS = {
  beginner: [
    { title: "Wonderful Tonight", artist: "Eric Clapton", chords: "G - D - C - D", chordSeq: ["G","D","C","D"], beatsPerChord: 4, tempo: 95, hasDrumTrack: true, drumPattern: "pop" },
    { title: "Knockin' on Heaven's Door", artist: "Bob Dylan", chords: "G - D - Am / G - D - C", chordSeq: ["G","D","Am","G","D","C"], beatsPerChord: 4, tempo: 69, hasDrumTrack: true, drumPattern: "rock-basic" },
    { title: "Horse With No Name", artist: "America", chords: "Em - D6add9", chordSeq: ["Em","D6add9"], beatsPerChord: 8, tempo: 100, hasDrumTrack: true, drumPattern: "pop" },
    { title: "Wish You Were Here", artist: "Pink Floyd", chords: "Em - G - A7sus4", chordSeq: ["Em","G","A7sus4","Em","G"], beatsPerChord: 4, tempo: 62, hasDrumTrack: false, drumPattern: null },
    { title: "Hey Joe", artist: "Jimi Hendrix", chords: "C - G - D - A - E", chordSeq: ["C","G","D","A","E"], beatsPerChord: 4, tempo: 82, hasDrumTrack: true, drumPattern: "rock-basic" },
    { title: "Love Me Do", artist: "The Beatles", chords: "G - C - G - C", chordSeq: ["G","C","G","C"], beatsPerChord: 4, tempo: 148, hasDrumTrack: true, drumPattern: "pop" },
    { title: "Three Little Birds", artist: "Bob Marley", chords: "A - D - A - E", chordSeq: ["A","D","A","E"], beatsPerChord: 4, tempo: 74, hasDrumTrack: true, drumPattern: "reggae" },
    { title: "Stand By Me", artist: "Ben E. King", chords: "A - F#m - D - E", chordSeq: ["A","F#m","D","E"], beatsPerChord: 4, tempo: 118, hasDrumTrack: true, drumPattern: "pop" },
    { title: "Bad Moon Rising", artist: "CCR", chords: "D - A - G", chordSeq: ["D","A","G","D"], beatsPerChord: 4, tempo: 176, hasDrumTrack: true, drumPattern: "rock-basic" },
    { title: "Wild Thing", artist: "The Troggs", chords: "A - D - E - D", chordSeq: ["A","D","E","D"], beatsPerChord: 4, tempo: 102, hasDrumTrack: true, drumPattern: "rock-basic" },
  ],
  intermediate: [
    { title: "Little Wing", artist: "Jimi Hendrix", chords: "Em - G - Am - Em - Bm", chordSeq: ["Em","G","Am","Em","Bm","Bb","Am","C","D"], beatsPerChord: 2, tempo: 68, hasDrumTrack: true, drumPattern: "rock-basic" },
    { title: "The Wind Cries Mary", artist: "Jimi Hendrix", chords: "F - Eb - Bb - Ab", chordSeq: ["F","Eb","Bb","Ab"], beatsPerChord: 4, tempo: 72, hasDrumTrack: true, drumPattern: "rock-basic" },
    { title: "All Along the Watchtower", artist: "Jimi Hendrix", chords: "Bm - A - G - A", chordSeq: ["Bm","A","G","A"], beatsPerChord: 4, tempo: 114, hasDrumTrack: true, drumPattern: "rock-driving" },
    { title: "Layla (Unplugged)", artist: "Eric Clapton", chords: "Dm - Bb - C - Dm", chordSeq: ["Dm","Bb","C","Dm"], beatsPerChord: 4, tempo: 95, hasDrumTrack: true, drumPattern: "blues-shuffle" },
    { title: "Crossroads", artist: "Eric Clapton / Cream", chords: "A7 - D7 - E7 (12-bar)", chordSeq: ["A7","A7","A7","A7","D7","D7","A7","A7","E7","D7","A7","E7"], beatsPerChord: 4, tempo: 130, hasDrumTrack: true, drumPattern: "blues-shuffle" },
    { title: "Cocaine", artist: "Eric Clapton", chords: "E - D - E (riff-based)", chordSeq: ["E","D","E","E","D","E"], beatsPerChord: 4, tempo: 108, hasDrumTrack: true, drumPattern: "rock-driving" },
    { title: "Black Dog", artist: "Led Zeppelin", chords: "A5 riff - E5", chordSeq: ["A5","A5","E5","A5"], beatsPerChord: 4, tempo: 100, hasDrumTrack: true, drumPattern: "rock-driving" },
    { title: "Pride and Joy", artist: "Stevie Ray Vaughan", chords: "E - A - B (shuffle)", chordSeq: ["E","E","E","E","A","A","E","E","B","A","E","B"], beatsPerChord: 4, tempo: 126, hasDrumTrack: true, drumPattern: "blues-shuffle" },
    { title: "Sultans of Swing", artist: "Dire Straits", chords: "Dm - C - Bb - A", chordSeq: ["Dm","C","Bb","A"], beatsPerChord: 4, tempo: 148, hasDrumTrack: true, drumPattern: "rock-basic" },
    { title: "Hotel California", artist: "Eagles", chords: "Bm - F# - A - E - G - D - Em - F#", chordSeq: ["Bm","F#","A","E","G","D","Em","F#"], beatsPerChord: 4, tempo: 74, hasDrumTrack: true, drumPattern: "rock-basic" },
    { title: "Stairway to Heaven", artist: "Led Zeppelin", chords: "Am - G#+ - C/G - D/F#", chordSeq: ["Am","G#+","C/G","D/F#"], beatsPerChord: 4, tempo: 82, hasDrumTrack: false, drumPattern: null },
    { title: "Comfortably Numb", artist: "Pink Floyd", chords: "Bm - A - G - Em", chordSeq: ["Bm","A","G","Em"], beatsPerChord: 4, tempo: 126, hasDrumTrack: true, drumPattern: "rock-basic" },
  ],
};

// ─── Audio Engine (Web Audio API) ────────────────────────────────────────────

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.metronomeInterval = null;
    this.drumInterval = null;
    this.sampleTrackInterval = null;
    this.isMetronomePlaying = false;
    this.isDrumPlaying = false;
    this.isSamplePlaying = false;
    this.beat = 0;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  playTone(freq, duration, type = "sine", volume = 0.3) {
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playNoise(duration, volume = 0.15) {
    this.init();
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.value = 8000;
    bandpass.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    source.connect(bandpass).connect(gain).connect(this.ctx.destination);
    source.start();
  }

  metronomeClick(isAccent) {
    this.playTone(isAccent ? 1200 : 800, 0.05, "sine", isAccent ? 0.5 : 0.3);
  }

  kick() {
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  snare() {
    this.playTone(200, 0.06, "triangle", 0.3);
    this.playNoise(0.1, 0.2);
  }

  hihat(open = false) {
    this.playNoise(open ? 0.15 : 0.04, open ? 0.12 : 0.08);
  }

  strumChord(chordName, duration = 0.8) {
    this.init();
    const freqs = getChordFrequencies(chordName);
    const t = this.ctx.currentTime;
    freqs.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      // stagger notes slightly for strum effect
      const offset = i * 0.012;
      gain.gain.setValueAtTime(0, t + offset);
      gain.gain.linearRampToValueAtTime(0.12, t + offset + 0.02);
      gain.gain.setValueAtTime(0.12, t + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + duration);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + duration);
    });
  }

  startMetronome(bpm, onBeat) {
    this.stopMetronome();
    this.init();
    this.isMetronomePlaying = true;
    this.beat = 0;
    const interval = (60 / bpm) * 1000;
    const tick = () => {
      const isAccent = this.beat % 4 === 0;
      this.metronomeClick(isAccent);
      if (onBeat) onBeat(this.beat % 4);
      this.beat++;
    };
    tick();
    this.metronomeInterval = setInterval(tick, interval);
  }

  stopMetronome() {
    this.isMetronomePlaying = false;
    if (this.metronomeInterval) {
      clearInterval(this.metronomeInterval);
      this.metronomeInterval = null;
    }
  }

  startDrumPattern(bpm, pattern, onBeat) {
    this.stopDrumPattern();
    this.init();
    this.isDrumPlaying = true;
    const sixteenth = (60 / bpm / 4) * 1000;
    let step = 0;
    const patterns = this.getDrumPattern(pattern);
    const tick = () => {
      const pos = step % 16;
      if (patterns.kick[pos]) this.kick();
      if (patterns.snare[pos]) this.snare();
      if (patterns.hihat[pos]) this.hihat(patterns.hihatOpen?.[pos]);
      if (pos % 4 === 0 && onBeat) onBeat(pos / 4);
      step++;
    };
    tick();
    this.drumInterval = setInterval(tick, sixteenth);
  }

  stopDrumPattern() {
    this.isDrumPlaying = false;
    if (this.drumInterval) {
      clearInterval(this.drumInterval);
      this.drumInterval = null;
    }
  }

  startSampleTrack(bpm, chordSeq, beatsPerChord, drumPattern, onChordChange, onBeat) {
    this.stopSampleTrack();
    this.stopMetronome();
    this.stopDrumPattern();
    this.init();
    this.isSamplePlaying = true;
    const beatMs = (60 / bpm) * 1000;
    const sixteenth = beatMs / 4;
    let step = 0;
    const totalBeats = chordSeq.length * beatsPerChord;
    const patterns = drumPattern ? this.getDrumPattern(drumPattern) : null;

    const tick = () => {
      const globalBeat = Math.floor(step / 4);
      const chordIdx = Math.floor(globalBeat / beatsPerChord) % chordSeq.length;
      const beatInChord = globalBeat % beatsPerChord;
      const subBeat = step % 4;

      // play drum pattern
      if (patterns) {
        const pos = step % 16;
        if (patterns.kick[pos]) this.kick();
        if (patterns.snare[pos]) this.snare();
        if (patterns.hihat[pos]) this.hihat(false);
      }

      // strum chord on beat 1 and 3 of each chord's measure
      if (subBeat === 0 && (beatInChord === 0 || beatInChord === 2)) {
        const chordName = chordSeq[chordIdx];
        const strumDur = (beatsPerChord >= 4 ? 2 : 1) * (60 / bpm);
        this.strumChord(chordName, Math.min(strumDur, 1.5));
      }

      if (subBeat === 0) {
        if (onBeat) onBeat(globalBeat % 4);
        if (beatInChord === 0 && onChordChange) onChordChange(chordIdx);
      }

      step++;
      // loop after going through all chords
      if (step >= totalBeats * 4) step = 0;
    };
    tick();
    this.sampleTrackInterval = setInterval(tick, sixteenth);
  }

  stopSampleTrack() {
    this.isSamplePlaying = false;
    if (this.sampleTrackInterval) {
      clearInterval(this.sampleTrackInterval);
      this.sampleTrackInterval = null;
    }
  }

  getDrumPattern(name) {
    const patterns = {
      "rock-basic": {
        kick:  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
        snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
        hihat: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
      },
      "rock-driving": {
        kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
        snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
        hihat: [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
      },
      "blues-shuffle": {
        kick:  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
        snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,1],
        hihat: [1,0,0,1, 0,0,1,0, 0,1,0,0, 1,0,0,1],
      },
      pop: {
        kick:  [1,0,0,0, 0,0,0,0, 1,0,1,0, 0,0,0,0],
        snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
        hihat: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
      },
      punk: {
        kick:  [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
        snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
        hihat: [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
      },
      reggae: {
        kick:  [0,0,0,0, 0,0,1,0, 0,0,0,0, 0,0,1,0],
        snare: [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
        hihat: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
      },
    };
    return patterns[name] || patterns["rock-basic"];
  }

  stopAll() {
    this.stopMetronome();
    this.stopDrumPattern();
    this.stopSampleTrack();
  }
}

const audioEngine = new AudioEngine();

// ─── Chord Diagram SVG Component ─────────────────────────────────────────────

function ChordDiagram({ chordName, size = "normal" }) {
  const chord = CHORD_DB[chordName];
  if (!chord) return <div className="text-xs text-gray-500 italic">({chordName})</div>;

  const w = size === "small" ? 60 : 80;
  const h = size === "small" ? 78 : 100;
  const padTop = size === "small" ? 16 : 20;
  const padLeft = size === "small" ? 10 : 14;
  const padRight = size === "small" ? 6 : 8;
  const fretH = size === "small" ? 10 : 14;
  const numFrets = 4;
  const strSpacing = (w - padLeft - padRight) / 5;
  const dotR = size === "small" ? 4 : 5.5;
  const fontSize = size === "small" ? 7 : 9;

  const baseFret = chord.baseFret || 1;
  const showBaseFret = baseFret > 1;

  return (
    <div className="flex flex-col items-center">
      <span className={`font-bold text-amber-400 ${size === "small" ? "text-xs" : "text-sm"} mb-0.5`}>
        {chord.label}
      </span>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {/* Nut or position marker */}
        {!showBaseFret ? (
          <rect x={padLeft - 1} y={padTop} width={strSpacing * 5 + 2} height={2.5} fill="#d4d4d8" rx={1} />
        ) : (
          <text x={padLeft - 7} y={padTop + fretH * 0.8} fontSize={fontSize - 1} fill="#9ca3af" textAnchor="middle">
            {baseFret}fr
          </text>
        )}

        {/* Fret lines */}
        {Array.from({ length: numFrets + 1 }).map((_, i) => (
          <line key={`f${i}`}
            x1={padLeft} y1={padTop + i * fretH}
            x2={padLeft + strSpacing * 5} y2={padTop + i * fretH}
            stroke="#4b5563" strokeWidth={i === 0 && !showBaseFret ? 0 : 0.8}
          />
        ))}

        {/* String lines */}
        {Array.from({ length: 6 }).map((_, i) => (
          <line key={`s${i}`}
            x1={padLeft + i * strSpacing} y1={padTop}
            x2={padLeft + i * strSpacing} y2={padTop + numFrets * fretH}
            stroke="#6b7280" strokeWidth={0.8 + (5 - i) * 0.12}
          />
        ))}

        {/* Barre indicator */}
        {chord.barre && (() => {
          const bf = chord.barre.fret - baseFret + 1;
          const fromX = padLeft + chord.barre.from * strSpacing;
          const toX = padLeft + chord.barre.to * strSpacing;
          const y = padTop + (bf - 0.5) * fretH;
          return (
            <rect x={fromX - dotR} y={y - dotR + 1} width={toX - fromX + dotR * 2} height={dotR * 2 - 2}
              rx={dotR} fill="#f59e0b" opacity={0.7}
            />
          );
        })()}

        {/* Finger dots & open/mute markers */}
        {chord.frets.map((fret, s) => {
          const x = padLeft + s * strSpacing;
          const finger = chord.fingers[s];
          if (fret === "-" || fret === -1) {
            return (
              <text key={s} x={x} y={padTop - 4} fontSize={fontSize} fill="#ef4444" textAnchor="middle" fontWeight="bold">
                ×
              </text>
            );
          }
          if (fret === 0) {
            return (
              <text key={s} x={x} y={padTop - 4} fontSize={fontSize} fill="#a3e635" textAnchor="middle">
                ○
              </text>
            );
          }
          const displayFret = fret - baseFret + 1;
          const y = padTop + (displayFret - 0.5) * fretH;
          if (finger === "B") return null; // covered by barre
          return (
            <g key={s}>
              <circle cx={x} cy={y} r={dotR} fill="#f59e0b" />
              <text x={x} y={y + (size === "small" ? 2.5 : 3)} fontSize={fontSize} fill="#1f2937"
                textAnchor="middle" fontWeight="bold">
                {finger === "T" ? "T" : finger}
              </text>
            </g>
          );
        })}

        {/* Finger legend at bottom */}
        <text x={w / 2} y={h - 2} fontSize={fontSize - 1.5} fill="#6b7280" textAnchor="middle">
          1=idx 2=mid 3=ring 4=pinky
        </text>
      </svg>
    </div>
  );
}

// ─── Tab Display Component ───────────────────────────────────────────────────

function TabDisplay({ lines }) {
  return (
    <div className="bg-gray-950 rounded-lg p-3 overflow-x-auto">
      <p className="text-xs text-emerald-400 font-semibold mb-1.5">Tab / Fingering</p>
      <pre className="text-xs leading-relaxed font-mono text-gray-300 whitespace-pre">
        {lines.join("\n")}
      </pre>
    </div>
  );
}

// ─── Shared UI Components ────────────────────────────────────────────────────

function MetronomeButton({ tempo, isPlaying, onToggle }) {
  return (
    <button onClick={onToggle}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
        isPlaying ? "bg-amber-500 text-white shadow-lg shadow-amber-500/30 scale-105" : "bg-gray-700 text-gray-200 hover:bg-gray-600"
      }`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2L8 22h8L12 2z" /><line x1="12" y1="8" x2="16" y2="4" />
      </svg>
      {isPlaying ? `Stop (${tempo} BPM)` : `Metronome: ${tempo} BPM`}
    </button>
  );
}

function DrumTrackButton({ pattern, tempo, isPlaying, onToggle }) {
  return (
    <button onClick={onToggle}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
        isPlaying ? "bg-purple-500 text-white shadow-lg shadow-purple-500/30 scale-105" : "bg-gray-700 text-gray-200 hover:bg-gray-600"
      }`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="4" />
        <line x1="12" y1="2" x2="12" y2="8" /><line x1="12" y1="16" x2="12" y2="22" />
      </svg>
      {isPlaying ? "Stop Drums" : `Drum Track: ${pattern}`}
    </button>
  );
}

function SampleTrackButton({ isPlaying, onToggle }) {
  return (
    <button onClick={onToggle}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
        isPlaying ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 scale-105" : "bg-gray-700 text-gray-200 hover:bg-gray-600"
      }`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        {isPlaying ? (
          <><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></>
        ) : (
          <polygon points="5,3 19,12 5,21" />
        )}
      </svg>
      {isPlaying ? "Stop Sample" : "Play Sample Track"}
    </button>
  );
}

function BeatIndicator({ currentBeat }) {
  return (
    <div className="flex gap-1.5 items-center">
      {[0, 1, 2, 3].map((b) => (
        <div key={b}
          className={`w-3 h-3 rounded-full transition-all duration-100 ${
            b === currentBeat ? (b === 0 ? "bg-amber-400 scale-125" : "bg-amber-300 scale-110") : "bg-gray-600"
          }`} />
      ))}
    </div>
  );
}

function Timer({ totalMinutes, isRunning, onToggle }) {
  const [secondsLeft, setSecondsLeft] = useState(totalMinutes * 60);
  const intervalRef = useRef(null);

  useEffect(() => { setSecondsLeft(totalMinutes * 60); }, [totalMinutes]);

  useEffect(() => {
    if (isRunning && secondsLeft > 0) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => { if (s <= 1) { onToggle(); return 0; } return s - 1; });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRunning, secondsLeft, onToggle]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const progress = 1 - secondsLeft / (totalMinutes * 60);

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-16 h-16">
        <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="#374151" strokeWidth="2.5" />
          <circle cx="18" cy="18" r="15.5" fill="none" stroke={secondsLeft < 60 ? "#ef4444" : "#f59e0b"}
            strokeWidth="2.5" strokeDasharray={`${progress * 97.4} 97.4`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-white">
          {mins}:{secs.toString().padStart(2, "0")}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <button onClick={onToggle}
          className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
            isRunning ? "bg-red-600 hover:bg-red-500 text-white" : "bg-green-600 hover:bg-green-500 text-white"
          }`}>
          {secondsLeft === 0 ? "Done!" : isRunning ? "Pause" : "Start"}
        </button>
        <button onClick={() => { if (isRunning) onToggle(); setSecondsLeft(totalMinutes * 60); }}
          className="px-3 py-1 rounded text-xs font-medium bg-gray-700 hover:bg-gray-600 text-gray-300">
          Reset
        </button>
      </div>
    </div>
  );
}

function DifficultySlider({ value, onChange }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`text-xs font-medium ${value === "beginner" ? "text-green-400" : "text-gray-500"}`}>Beginner</span>
      <button onClick={() => onChange(value === "beginner" ? "intermediate" : "beginner")}
        className={`relative w-14 h-7 rounded-full transition-colors ${value === "intermediate" ? "bg-orange-500" : "bg-green-500"}`}>
        <div className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${value === "intermediate" ? "translate-x-7" : "translate-x-0.5"}`} />
      </button>
      <span className={`text-xs font-medium ${value === "intermediate" ? "text-orange-400" : "text-gray-500"}`}>Intermediate</span>
    </div>
  );
}

// ─── Lesson Card ─────────────────────────────────────────────────────────────

function LessonCard({ lesson, isExpanded, onToggle }) {
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [drumOn, setDrumOn] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(-1);

  const toggleMetronome = useCallback(() => {
    if (metronomeOn) { audioEngine.stopMetronome(); setMetronomeOn(false); setCurrentBeat(-1); }
    else {
      if (drumOn) { audioEngine.stopDrumPattern(); setDrumOn(false); }
      audioEngine.startMetronome(lesson.tempo, (b) => setCurrentBeat(b)); setMetronomeOn(true);
    }
  }, [metronomeOn, drumOn, lesson.tempo]);

  const toggleDrum = useCallback(() => {
    if (drumOn) { audioEngine.stopDrumPattern(); setDrumOn(false); setCurrentBeat(-1); }
    else {
      if (metronomeOn) { audioEngine.stopMetronome(); setMetronomeOn(false); }
      audioEngine.startDrumPattern(lesson.tempo, lesson.drumPattern, (b) => setCurrentBeat(b)); setDrumOn(true);
    }
  }, [drumOn, metronomeOn, lesson.tempo, lesson.drumPattern]);

  useEffect(() => () => audioEngine.stopAll(), []);

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
      <button onClick={() => {
        if (isExpanded) { audioEngine.stopAll(); setMetronomeOn(false); setDrumOn(false); setCurrentBeat(-1); }
        onToggle();
      }} className="w-full p-4 flex items-center justify-between text-left hover:bg-gray-750">
        <div>
          <h3 className="text-white font-semibold">{lesson.title}</h3>
          <p className="text-gray-400 text-sm mt-0.5">{lesson.description}</p>
        </div>
        <div className="flex items-center gap-3 ml-4 shrink-0">
          <span className="text-xs text-gray-500 bg-gray-700 px-2 py-1 rounded">{lesson.tempo} BPM</span>
          <span className="text-xs text-gray-500 bg-gray-700 px-2 py-1 rounded">{lesson.duration} min</span>
          <svg className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? "rotate-180" : ""}`}
            fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 border-t border-gray-700 pt-3 space-y-3">
          {/* Chord diagrams */}
          {lesson.chordNames && lesson.chordNames.length > 0 && (
            <div>
              <p className="text-xs text-gray-500 font-semibold mb-2">Chord Shapes & Fingering</p>
              <div className="flex flex-wrap gap-3">
                {lesson.chordNames.map((cn) => <ChordDiagram key={cn} chordName={cn} />)}
              </div>
            </div>
          )}

          {/* Tab */}
          {lesson.tab && <TabDisplay lines={lesson.tab} />}

          {/* Audio controls */}
          <div className="flex flex-wrap items-center gap-3">
            <MetronomeButton tempo={lesson.tempo} isPlaying={metronomeOn} onToggle={toggleMetronome} />
            {lesson.hasDrumTrack && (
              <DrumTrackButton pattern={lesson.drumPattern} tempo={lesson.tempo} isPlaying={drumOn} onToggle={toggleDrum} />
            )}
            {(metronomeOn || drumOn) && <BeatIndicator currentBeat={currentBeat} />}
          </div>

          {/* Tips */}
          {lesson.tips && (
            <div className="bg-gray-900 rounded-lg p-3">
              <p className="text-xs text-amber-400 font-semibold mb-1">Tips</p>
              <ul className="text-sm text-gray-300 space-y-1">
                {lesson.tips.map((tip, i) => (
                  <li key={i} className="flex gap-2"><span className="text-amber-500">•</span> {tip}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Famous songs using these chords */}
          {lesson.famousSongs && lesson.famousSongs.length > 0 && (
            <div className="bg-gray-900 rounded-lg p-3">
              <p className="text-xs text-purple-400 font-semibold mb-1">Songs that use this progression</p>
              <ul className="text-sm text-gray-300 space-y-1">
                {lesson.famousSongs.map((song, i) => (
                  <li key={i} className="flex gap-2"><span className="text-purple-500">♪</span> {song}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Video links */}
          {lesson.videoLinks && lesson.videoLinks.length > 0 && (
            <div>
              <p className="text-xs text-blue-400 font-semibold mb-2">Learn more from the pros</p>
              <div className="flex flex-wrap gap-2">
                {lesson.videoLinks.map((link, i) => (
                  <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-900/40 hover:bg-blue-800/60 border border-blue-700/50 hover:border-blue-500 text-blue-300 hover:text-blue-200 rounded-lg text-xs font-medium transition-all">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                    </svg>
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Song Card ───────────────────────────────────────────────────────────────

function SongCard({ song }) {
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [drumOn, setDrumOn] = useState(false);
  const [sampleOn, setSampleOn] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(-1);
  const [activeChordIdx, setActiveChordIdx] = useState(-1);
  const [expanded, setExpanded] = useState(false);

  const stopEverything = useCallback(() => {
    audioEngine.stopAll();
    setMetronomeOn(false); setDrumOn(false); setSampleOn(false);
    setCurrentBeat(-1); setActiveChordIdx(-1);
  }, []);

  const toggleMetronome = useCallback(() => {
    if (metronomeOn) { audioEngine.stopMetronome(); setMetronomeOn(false); setCurrentBeat(-1); }
    else {
      if (drumOn) { audioEngine.stopDrumPattern(); setDrumOn(false); }
      if (sampleOn) { audioEngine.stopSampleTrack(); setSampleOn(false); setActiveChordIdx(-1); }
      audioEngine.startMetronome(song.tempo, (b) => setCurrentBeat(b)); setMetronomeOn(true);
    }
  }, [metronomeOn, drumOn, sampleOn, song.tempo]);

  const toggleDrum = useCallback(() => {
    if (drumOn) { audioEngine.stopDrumPattern(); setDrumOn(false); setCurrentBeat(-1); }
    else {
      if (metronomeOn) { audioEngine.stopMetronome(); setMetronomeOn(false); }
      if (sampleOn) { audioEngine.stopSampleTrack(); setSampleOn(false); setActiveChordIdx(-1); }
      audioEngine.startDrumPattern(song.tempo, song.drumPattern, (b) => setCurrentBeat(b)); setDrumOn(true);
    }
  }, [drumOn, metronomeOn, sampleOn, song.tempo, song.drumPattern]);

  const toggleSample = useCallback(() => {
    if (sampleOn) { audioEngine.stopSampleTrack(); setSampleOn(false); setCurrentBeat(-1); setActiveChordIdx(-1); }
    else {
      if (metronomeOn) { audioEngine.stopMetronome(); setMetronomeOn(false); }
      if (drumOn) { audioEngine.stopDrumPattern(); setDrumOn(false); }
      audioEngine.startSampleTrack(
        song.tempo, song.chordSeq, song.beatsPerChord, song.drumPattern,
        (idx) => setActiveChordIdx(idx),
        (b) => setCurrentBeat(b)
      );
      setSampleOn(true);
    }
  }, [sampleOn, metronomeOn, drumOn, song]);

  useEffect(() => () => audioEngine.stopAll(), []);

  // Deduplicate chords for diagram display
  const uniqueChords = [...new Set(song.chordSeq)];

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
      <button onClick={() => { if (expanded) stopEverything(); setExpanded(!expanded); }}
        className="w-full p-4 flex items-center justify-between text-left hover:bg-gray-750">
        <div>
          <h3 className="text-white font-semibold">{song.title}</h3>
          <p className="text-gray-400 text-sm">{song.artist}</p>
        </div>
        <span className="text-xs text-gray-500 bg-gray-700 px-2 py-1 rounded shrink-0">{song.tempo} BPM</span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-700 pt-3 space-y-3">
          {/* Chord progression with highlight */}
          <div>
            <p className="text-xs text-gray-500 font-semibold mb-1">Chord Progression</p>
            <div className="flex flex-wrap gap-1.5">
              {song.chordSeq.map((c, i) => (
                <span key={i}
                  className={`px-2 py-0.5 rounded text-sm font-mono transition-all ${
                    i === activeChordIdx
                      ? "bg-emerald-500 text-white scale-110 shadow-lg shadow-emerald-500/30"
                      : "bg-gray-700 text-gray-300"
                  }`}>
                  {c}
                </span>
              ))}
            </div>
          </div>

          {/* Chord diagrams */}
          <div>
            <p className="text-xs text-gray-500 font-semibold mb-2">Chord Shapes & Fingering</p>
            <div className="flex flex-wrap gap-2">
              {uniqueChords.map((cn) => <ChordDiagram key={cn} chordName={cn} size="small" />)}
            </div>
          </div>

          {/* Audio controls */}
          <div className="flex flex-wrap items-center gap-3">
            <SampleTrackButton isPlaying={sampleOn} onToggle={toggleSample} />
            <MetronomeButton tempo={song.tempo} isPlaying={metronomeOn} onToggle={toggleMetronome} />
            {song.hasDrumTrack && (
              <DrumTrackButton pattern={song.drumPattern} tempo={song.tempo} isPlaying={drumOn} onToggle={toggleDrum} />
            )}
            {(metronomeOn || drumOn || sampleOn) && <BeatIndicator currentBeat={currentBeat} />}
          </div>

          {sampleOn && (
            <p className="text-xs text-emerald-400 italic">
              Playing through the chord progression — follow along above. The highlighted chord is playing now.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────

export default function GuitarPracticeApp() {
  const [difficulty, setDifficulty] = useState("beginner");
  const [tab, setTab] = useState("lessons");
  const [expandedLesson, setExpandedLesson] = useState(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const PRACTICE_MINUTES = 30;

  const lessons = LESSONS[difficulty];
  const songs = SONGS[difficulty];

  const handleDifficultyChange = (d) => {
    audioEngine.stopAll(); setExpandedLesson(null); setDifficulty(d);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-500 rounded-lg flex items-center justify-center text-lg">🎸</div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Guitar Practice</h1>
              <p className="text-xs text-gray-400">Colm's daily session</p>
            </div>
          </div>
          <Timer totalMinutes={PRACTICE_MINUTES} isRunning={timerRunning} onToggle={() => setTimerRunning((r) => !r)} />
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <DifficultySlider value={difficulty} onChange={handleDifficultyChange} />
          <div className="flex bg-gray-800 rounded-lg p-1">
            {["lessons", "songs"].map((t) => (
              <button key={t} onClick={() => { setTab(t); audioEngine.stopAll(); setExpandedLesson(null); }}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors capitalize ${
                  tab === t ? "bg-amber-500 text-white" : "text-gray-400 hover:text-gray-200"
                }`}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {tab === "lessons" && (
          <div className="space-y-2">
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
              {difficulty} Lessons ({lessons.length})
            </p>
            {lessons.map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} isExpanded={expandedLesson === lesson.id}
                onToggle={() => setExpandedLesson(expandedLesson === lesson.id ? null : lesson.id)} />
            ))}
          </div>
        )}

        {tab === "songs" && (
          <div className="space-y-2">
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
              {difficulty} Songs ({songs.length})
            </p>
            {songs.map((song, i) => <SongCard key={i} song={song} />)}
          </div>
        )}

        <div className="text-center text-xs text-gray-600 py-4">
          Tip: In songs, hit "Play Sample Track" to hear the chord progression played through — follow the highlighted chord and play along!
        </div>
      </div>
    </div>
  );
}
