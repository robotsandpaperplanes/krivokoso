// Structured adaptations of existing prototype lessons, not an approved course catalog.
// Groups preserve music.js category labels; track/chapter remain unapproved (null).
// Prerequisites are temporary Student Preview fixtures, not production course policy.
export const studentCatalog = {
  "catalogVersion": 1,
  "status": "prototype",
  "groups": [
    {
      "id": "source-basics",
      "title": "THE BASICS",
      "lessonIds": [
        "preview-notes"
      ]
    },
    {
      "id": "source-intervals",
      "title": "INTERVALS",
      "lessonIds": [
        "preview-intervals"
      ]
    },
    {
      "id": "source-first-chord",
      "title": "YOUR FIRST CHORD",
      "lessonIds": [
        "preview-chord"
      ]
    }
  ],
  "lessons": [
    {
      "schemaVersion": 1,
      "contentVersion": "1.0.0",
      "id": "preview-notes",
      "title": "Meet the notes",
      "description": "A whole new kind of alphabet.",
      "track": null,
      "chapter": null,
      "objectives": [
        "Find and play C, D and E on the piano."
      ],
      "estimatedDurationMinutes": null,
      "prerequisites": [],
      "provenance": {
        "status": "prototype",
        "sources": [
          "ui/src/music.js",
          "curriculum/content/README.md",
          "ui/src/lesson-content.js",
          "curriculum/DECISIONS.md#curriculum-integration-vertical-slice--2026-11-28"
        ]
      },
      "blocks": [
        {
          "id": "explain-0",
          "type": "explanation",
          "title": "Hello, C.",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "text": "Music uses just seven letter names: A, B, C, D, E, F, and G. Let’s start with C. On a piano, C is the white key just to the left of two black keys."
          }
        },
        {
          "id": "practice-0",
          "type": "guided-practice",
          "title": "Find and play a C.",
          "optional": false,
          "completion": "correct",
          "config": {
            "exerciseId": "note-0"
          }
        },
        {
          "id": "explain-1",
          "type": "explanation",
          "title": "One small step.",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "text": "The white key right after C is D. Each neighboring white key moves to the next letter in our musical alphabet."
          }
        },
        {
          "id": "practice-1",
          "type": "guided-practice",
          "title": "Now find and play a D.",
          "optional": false,
          "completion": "correct",
          "config": {
            "exerciseId": "note-1"
          }
        },
        {
          "id": "explain-2",
          "type": "explanation",
          "title": "You’re making music.",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "text": "Now find E, the next white key after D. C, D, and E are the first three notes of the C major scale. Small steps, real music."
          }
        },
        {
          "id": "practice-2",
          "type": "guided-practice",
          "title": "Finish by playing an E.",
          "optional": false,
          "completion": "correct",
          "config": {
            "exerciseId": "note-2"
          }
        },
        {
          "id": "finish",
          "type": "lesson-completion",
          "title": "Lesson complete",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "text": "You found C, D and E on the piano."
          }
        }
      ],
      "exercises": {
        "note-0": {
          "id": "note-0",
          "type": "note-selection",
          "objective": "Find and play C, D and E on the piano.",
          "instructions": "Find and play a C.",
          "initial": {
            "notes": []
          },
          "interaction": {
            "instrument": "piano",
            "mode": "pitch-class-set",
            "count": 1
          },
          "answer": [
            60
          ],
          "hints": [
            "Look for a key labeled C. It is just before a group of two black keys."
          ],
          "feedback": {
            "correct": "Music uses just seven letter names: A, B, C, D, E, F, and G. Let’s start with C. On a piano, C is the white key just to the left of two black keys.",
            "incorrect": "Look for a key labeled C. It is just before a group of two black keys."
          },
          "retry": {
            "maxAttempts": null
          },
          "completion": {
            "correctAnswers": 1
          }
        },
        "note-1": {
          "id": "note-1",
          "type": "note-selection",
          "objective": "Find and play C, D and E on the piano.",
          "instructions": "Now find and play a D.",
          "initial": {
            "notes": []
          },
          "interaction": {
            "instrument": "piano",
            "mode": "pitch-class-set",
            "count": 1
          },
          "answer": [
            62
          ],
          "hints": [
            "D is the white key between the two black keys."
          ],
          "feedback": {
            "correct": "The white key right after C is D. Each neighboring white key moves to the next letter in our musical alphabet.",
            "incorrect": "D is the white key between the two black keys."
          },
          "retry": {
            "maxAttempts": null
          },
          "completion": {
            "correctAnswers": 1
          }
        },
        "note-2": {
          "id": "note-2",
          "type": "note-selection",
          "objective": "Find and play C, D and E on the piano.",
          "instructions": "Finish by playing an E.",
          "initial": {
            "notes": []
          },
          "interaction": {
            "instrument": "piano",
            "mode": "pitch-class-set",
            "count": 1
          },
          "answer": [
            64
          ],
          "hints": [
            "E is the white key immediately after the group of two black keys."
          ],
          "feedback": {
            "correct": "Now find E, the next white key after D. C, D, and E are the first three notes of the C major scale. Small steps, real music.",
            "incorrect": "E is the white key immediately after the group of two black keys."
          },
          "retry": {
            "maxAttempts": null
          },
          "completion": {
            "correctAnswers": 1
          }
        }
      },
      "completion": {
        "requiredBlockIds": [
          "explain-0",
          "practice-0",
          "explain-1",
          "practice-1",
          "explain-2",
          "practice-2",
          "finish"
        ]
      }
    },
    {
      "schemaVersion": 1,
      "contentVersion": "1.0.0",
      "id": "preview-intervals",
      "title": "A little distance",
      "description": "The space between two notes.",
      "track": null,
      "chapter": null,
      "objectives": [
        "Play a major second, major third and perfect fifth above C."
      ],
      "estimatedDurationMinutes": null,
      "prerequisites": [
        "preview-notes"
      ],
      "provenance": {
        "status": "prototype",
        "sources": [
          "ui/src/music.js",
          "curriculum/content/README.md",
          "ui/src/lesson-content.js",
          "curriculum/DECISIONS.md#curriculum-integration-vertical-slice--2026-11-28"
        ]
      },
      "blocks": [
        {
          "id": "explain-0",
          "type": "definition",
          "title": "Two notes, one interval.",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "term": "Interval",
            "text": "An interval is the distance between two notes. Play C, then the D next to it. This is a major second: a small step of two semitones."
          }
        },
        {
          "id": "listen-0",
          "type": "audio-example",
          "title": "Listen to the distance",
          "optional": false,
          "completion": "interaction",
          "config": {
            "text": "Play C, then D just above it.",
            "notes": [
              60,
              62
            ],
            "pattern": "sequence",
            "durationMs": 550
          }
        },
        {
          "id": "practice-0",
          "type": "independent-practice",
          "title": "C4 → D4",
          "optional": false,
          "completion": "correct",
          "config": {
            "exerciseId": "interval-0"
          }
        },
        {
          "id": "explain-1",
          "type": "definition",
          "title": "A little more room.",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "term": "Major third",
            "text": "Play C, then E above it. Count the letter names: C, D, E. This is a third. This particular third spans four semitones, so we call it a major third."
          }
        },
        {
          "id": "listen-1",
          "type": "audio-example",
          "title": "Listen to the distance",
          "optional": false,
          "completion": "interaction",
          "config": {
            "text": "Play C, then E above it.",
            "notes": [
              60,
              64
            ],
            "pattern": "sequence",
            "durationMs": 550
          }
        },
        {
          "id": "practice-1",
          "type": "independent-practice",
          "title": "C4 → E4",
          "optional": false,
          "completion": "correct",
          "config": {
            "exerciseId": "interval-1"
          }
        },
        {
          "id": "explain-2",
          "type": "definition",
          "title": "A beautiful leap.",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "term": "Perfect fifth",
            "text": "Now play C, then G above it. C, D, E, F, G: five letter names. This seven-semitone interval is called a perfect fifth. Hear how open it sounds?"
          }
        },
        {
          "id": "listen-2",
          "type": "audio-example",
          "title": "Listen to the distance",
          "optional": false,
          "completion": "interaction",
          "config": {
            "text": "Play C, then G above it.",
            "notes": [
              60,
              67
            ],
            "pattern": "sequence",
            "durationMs": 550
          }
        },
        {
          "id": "practice-2",
          "type": "independent-practice",
          "title": "C4 → G4",
          "optional": false,
          "completion": "correct",
          "config": {
            "exerciseId": "interval-2"
          }
        },
        {
          "id": "finish",
          "type": "lesson-completion",
          "title": "Lesson complete",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "text": "You played a major second, major third and perfect fifth above C."
          }
        }
      ],
      "exercises": {
        "interval-0": {
          "id": "interval-0",
          "type": "note-selection",
          "objective": "Play a major second, major third and perfect fifth above C.",
          "instructions": "Play C4, then D4 above it, and check your answer.",
          "initial": {
            "notes": []
          },
          "interaction": {
            "instrument": "piano",
            "mode": "midi-sequence",
            "count": 2
          },
          "answer": [
            60,
            62
          ],
          "hints": [
            "Start on C, then play the next white key, D. Use C4 and D4; play C4 first."
          ],
          "feedback": {
            "correct": "An interval is the distance between two notes. Play C, then the D next to it. This is a major second: a small step of two semitones.",
            "incorrect": "Start on C, then play the next white key, D. Use C4 and D4; play C4 first. This task checks the exact pitches and their order."
          },
          "retry": {
            "maxAttempts": null
          },
          "completion": {
            "correctAnswers": 1
          }
        },
        "interval-1": {
          "id": "interval-1",
          "type": "note-selection",
          "objective": "Play a major second, major third and perfect fifth above C.",
          "instructions": "Play C4, then E4 above it, and check your answer.",
          "initial": {
            "notes": []
          },
          "interaction": {
            "instrument": "piano",
            "mode": "midi-sequence",
            "count": 2
          },
          "answer": [
            60,
            64
          ],
          "hints": [
            "Leave one white key (D) between C and E. Use C4 and E4; play C4 first."
          ],
          "feedback": {
            "correct": "Play C, then E above it. Count the letter names: C, D, E. This is a third. This particular third spans four semitones, so we call it a major third.",
            "incorrect": "Leave one white key (D) between C and E. Use C4 and E4; play C4 first. This task checks the exact pitches and their order."
          },
          "retry": {
            "maxAttempts": null
          },
          "completion": {
            "correctAnswers": 1
          }
        },
        "interval-2": {
          "id": "interval-2",
          "type": "note-selection",
          "objective": "Play a major second, major third and perfect fifth above C.",
          "instructions": "Play C4, then G4 above it, and check your answer.",
          "initial": {
            "notes": []
          },
          "interaction": {
            "instrument": "piano",
            "mode": "midi-sequence",
            "count": 2
          },
          "answer": [
            60,
            67
          ],
          "hints": [
            "From C, count five white keys including C. You will land on G. Use C4 and G4; play C4 first."
          ],
          "feedback": {
            "correct": "Now play C, then G above it. C, D, E, F, G: five letter names. This seven-semitone interval is called a perfect fifth. Hear how open it sounds?",
            "incorrect": "From C, count five white keys including C. You will land on G. Use C4 and G4; play C4 first. This task checks the exact pitches and their order."
          },
          "retry": {
            "maxAttempts": null
          },
          "completion": {
            "correctAnswers": 1
          }
        }
      },
      "completion": {
        "requiredBlockIds": [
          "explain-0",
          "listen-0",
          "practice-0",
          "explain-1",
          "listen-1",
          "practice-1",
          "explain-2",
          "listen-2",
          "practice-2",
          "finish"
        ]
      }
    },
    {
      "schemaVersion": 1,
      "contentVersion": "1.0.0",
      "id": "preview-chord",
      "title": "Your first chord",
      "description": "Build C major from its root, third and fifth.",
      "track": null,
      "chapter": null,
      "objectives": [
        "Build C major using the pitch classes C, E and G."
      ],
      "estimatedDurationMinutes": null,
      "prerequisites": [
        "preview-intervals"
      ],
      "provenance": {
        "status": "prototype",
        "sources": [
          "ui/src/music.js",
          "curriculum/content/README.md",
          "ui/src/lesson-app.js",
          "ui/src/kit-explainer-data.js",
          "ui/src/lesson-content.js",
          "curriculum/DECISIONS.md#curriculum-integration-vertical-slice--2026-11-28"
        ]
      },
      "blocks": [
        {
          "id": "intro",
          "type": "introduction",
          "title": "Your first chord",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "text": "A chord is a group of notes played together. Let’s build C major. Its root, or home note, is C. Select a C to begin."
          }
        },
        {
          "id": "explore",
          "type": "interactive-demonstration",
          "title": "Explore the notes",
          "optional": false,
          "completion": "interaction",
          "config": {
            "text": "Play C, E and G on the piano.",
            "component": "piano"
          }
        },
        {
          "id": "instructions",
          "type": "practice-instructions",
          "title": "Build the triad",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "text": "Choose C, E and G, then check your chord."
          }
        },
        {
          "id": "practice",
          "type": "guided-practice",
          "title": "C major",
          "optional": false,
          "completion": "correct",
          "config": {
            "exerciseId": "triad"
          }
        },
        {
          "id": "summary",
          "type": "summary",
          "title": "Root, third, fifth",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "text": "Add G, a perfect fifth above C. Root, third, fifth: C, E, G. You’ve built a C major triad. Listen to the three notes together."
          }
        },
        {
          "id": "listen-chord",
          "type": "audio-example",
          "title": "Listen to C major",
          "optional": false,
          "completion": "interaction",
          "config": {
            "text": "Add G, a perfect fifth above C. Root, third, fifth: C, E, G. You’ve built a C major triad. Listen to the three notes together.",
            "notes": [60, 64, 67],
            "pattern": "together",
            "durationMs": 900
          }
        },
        {
          "id": "finish",
          "type": "lesson-completion",
          "title": "Lesson complete",
          "optional": false,
          "completion": "acknowledge",
          "config": {
            "text": "You’ve built a C major triad."
          }
        }
      ],
      "exercises": {
        "triad": {
          "id": "triad",
          "type": "note-selection",
          "objective": "Build C major using the pitch classes C, E and G.",
          "instructions": "Choose C, E and G, then check your chord.",
          "initial": {
            "notes": []
          },
          "interaction": {
            "instrument": "piano",
            "mode": "pitch-class-set",
            "count": 3
          },
          "answer": [
            60,
            64,
            67
          ],
          "hints": [
            "C is the root, E the major third, and G the perfect fifth."
          ],
          "feedback": {
            "correct": "C, E and G form C major: a root, major third and perfect fifth.",
            "incorrect": "C is the root, E the major third, and G the perfect fifth."
          },
          "retry": {
            "maxAttempts": null
          },
          "completion": {
            "correctAnswers": 1
          }
        }
      },
      "completion": {
        "requiredBlockIds": [
          "intro",
          "explore",
          "instructions",
          "practice",
          "summary",
          "listen-chord",
          "finish"
        ]
      }
    }
  ]
};

export const studentLessons = studentCatalog.lessons;
