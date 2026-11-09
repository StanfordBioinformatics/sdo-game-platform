/* Original Story 1 content; local-edition projection. */
window.OMICS_STORY_MODULES = {
  "statistics-visualization": {
    "id": "statistics-visualization",
    "title": "Statistics and Visualization: Bioinformatics Training Academy",
    "menuTitle": "Statistics and Visualization",
    "menuSubtitle": "Statistics foundation, normalization, heatmaps, pattern maps, and evidence stories.",
    "menuIcon": "📊",
    "subtitle": "{heroName} follows the Evidence Academy route through waterfront stops for each statistics and visualization teacher, ending at the Grand Hall finale.",
    "short": "Stats + Viz",
    "concept": "overview",
    "lesson": "Build a statistics foundation first, then use normalization, heatmaps, UMAP, PCA, and volcano plots to read biomedical evidence.",
    "heroIds": [
      "sinbad",
      "leila_dunes"
    ],
    "initialDiscovered": [
      "sinbad_intro"
    ],
    "finalLessonId": "sultan_finale",
    "completionLabel": "Finish training",
    "startX": 0.5,
    "startLaneBias": 1,
    "startMessage": "{heroName} begins the Evidence Academy route. Keep moving right, meet each teacher, and complete every checkpoint before the Grand Hall finale.",
    "explorePrompt": "Stay on the waterfront passage and keep moving right to the next teacher.",
    "startModal": "Mission: travel through the Statistics and Visualization Evidence Academy, meet each teacher, and build the skills needed for the Grand Hall capstone: central tendency, outliers, standard deviation, normalization, heatmaps, UMAP, PCA, volcano plots, p-values, and FDR.",
    "storyIntroPrimaryLabel": "Let’s go and learn",
    "storyIntroSlides": [
      {
        "id": "story1_intro_01",
        "eyebrow": "Story 1 • Numbers at sunset",
        "headline": "A Puzzle in the Ledger",
        "sceneImg": "assets/story1_intro/story1_intro_scene1.png",
        "sceneStyle": "object-fit:contain;object-position:center center;",
        "leftImg": "assets/story1_intro/leila_intro_portrait.png",
        "leftName": "Leila",
        "leftRole": "Desert data explorer",
        "leftTag": "Guide",
        "rightImg": "assets/story1_intro/sinbad_intro_portrait.png",
        "rightName": "Sinbad",
        "rightRole": "Adventurer merchant",
        "rightTag": "Learner",
        "dialogueSide": "left",
        "dialogueWidth": "36%",
        "dialogueTop": "54%",
        "dialogueShift": "0",
        "leftInset": "2%",
        "heroInset": "2%",
        "mainMinHeight": "560px",
        "speakerSides": {
          "Leila": "left",
          "Sinbad": "right"
        },
        "footerText": "Learning focus: averages show the center; variation shows how much values spread.",
        "dialogue": "Leila:\nSinbad, you look troubled. What are you trying to solve?\n\nSinbad:\nI am stuck on a simple statistics question.\n\nSinbad:\nTwo merchants can have the same average price, yet one stall is steady and the other is unpredictable.\n\nSinbad:\nI understand the average... but I do not yet understand the spread."
      },
      {
        "id": "story1_intro_02",
        "eyebrow": "Story 1 • To the bazaar",
        "headline": "Let’s Go and Learn",
        "sceneImg": "assets/story1_intro/story1_intro_scene2.png",
        "sceneStyle": "object-fit:contain;object-position:center center;",
        "leftImg": "assets/story1_intro/leila_intro_portrait.png",
        "leftName": "Leila",
        "leftRole": "Desert data explorer",
        "leftTag": "Guide",
        "rightImg": "assets/story1_intro/sinbad_intro_portrait.png",
        "rightName": "Sinbad",
        "rightRole": "Adventurer merchant",
        "rightTag": "Learner",
        "dialogueSide": "left",
        "dialogueWidth": "38%",
        "dialogueTop": "52%",
        "dialogueShift": "0",
        "leftInset": "2%",
        "heroInset": "2%",
        "mainMinHeight": "560px",
        "speakerSides": {
          "Leila": "left",
          "Sinbad": "right"
        },
        "footerText": "Learning focus: real examples make averages, range, and spread easier to compare.",
        "primaryButtonLabel": "Let’s go and learn",
        "secondaryButtonLabel": "Skip intro",
        "dialogue": "Leila:\nThen let us leave the desk and go where the numbers live.\n\nLeila:\nIn the bazaar we can compare prices, baskets, and customers. We will see statistics with our own eyes.\n\nSinbad:\nYou are right, Leila.\n\nSinbad:\nLet’s go and learn."
      }
    ],
    "winCards": [
      [
        "Training complete",
        "{heroName} completed the interactive training route, reached the Grand Hall finale, and earned <b>{score}</b> Academy Points."
      ],
      [
        "Concepts covered",
        "Mean, median, mode, outliers, standard deviation, normalization, correlation heatmaps, gene-expression heatmaps, UMAP, PCA, batch effects, volcano plots, p-values, and FDR."
      ],
      [
        "Next step",
        "You can now move from raw biomedical measurements to fair comparisons, visual patterns, quality checks, and statistically supported evidence stories."
      ]
    ],
    "progressLabels": [
      [
        "rafiq_start",
        "Question",
        "lesson"
      ],
      [
        "lina_central_tendency",
        "Center",
        "lesson"
      ],
      [
        "omar_outliers",
        "Outliers",
        "lesson"
      ],
      [
        "idris_standard_deviation",
        "Spread",
        "lesson"
      ],
      [
        "safiya_normalization",
        "Normalize",
        "lesson"
      ],
      [
        "nuri_correlation_heatmap",
        "Correlation",
        "lesson"
      ],
      [
        "nuri_gene_heatmap",
        "Gene Map",
        "lesson"
      ],
      [
        "safiya_clustering",
        "UMAP",
        "lesson"
      ],
      [
        "idris_pca",
        "PCA",
        "lesson"
      ],
      [
        "mira_final",
        "Volcano",
        "lesson"
      ],
      [
        "sultan_finale",
        "Final",
        "lesson"
      ]
    ],
    "objectiveSteps": [
      {
        "id": "rafiq_start",
        "kind": "lesson",
        "text": "Start with a simple question before choosing a picture"
      },
      {
        "id": "lina_central_tendency",
        "kind": "lesson",
        "text": "Learn mean, median, and mode, then choose the center measure that fits the data"
      },
      {
        "id": "omar_outliers",
        "kind": "lesson",
        "text": "See how outliers pull the mean and why median can be safer"
      },
      {
        "id": "idris_standard_deviation",
        "kind": "lesson",
        "text": "Measure spread with standard deviation"
      },
      {
        "id": "safiya_normalization",
        "kind": "lesson",
        "text": "Put age, cholesterol, heart rate, and gene values on a fair scale"
      },
      {
        "id": "nuri_correlation_heatmap",
        "kind": "lesson",
        "text": "Read relationship strength with a correlation heatmap"
      },
      {
        "id": "nuri_gene_heatmap",
        "kind": "lesson",
        "text": "Read gene-expression heatmaps across samples and conditions"
      },
      {
        "id": "safiya_clustering",
        "kind": "lesson",
        "text": "Use UMAP and clustering to find possible neighborhoods, then label them with evidence"
      },
      {
        "id": "idris_pca",
        "kind": "lesson",
        "text": "Use PCA to summarize major variation and check for quality or batch effects"
      },
      {
        "id": "mira_final",
        "kind": "lesson",
        "text": "Use volcano plots, p-values, and FDR to rank evidence"
      },
      {
        "id": "sultan_finale",
        "kind": "lesson",
        "text": "Enter the Grand Hall and build the full evidence story"
      }
    ],
    "hints": [
      {
        "id": "rafiq_start",
        "kind": "lesson",
        "text": "Begin at the start house and ask Rafiq how to choose a simple data picture."
      },
      {
        "id": "lina_central_tendency",
        "kind": "lesson",
        "text": "Walk to the open promenade to learn mean, median, and mode."
      },
      {
        "id": "omar_outliers",
        "kind": "lesson",
        "text": "Continue to the red training stall to see how one strange value can pull the mean."
      },
      {
        "id": "idris_standard_deviation",
        "kind": "lesson",
        "text": "Meet Farid at the bronze spread shop to measure distance from the center."
      },
      {
        "id": "safiya_normalization",
        "kind": "lesson",
        "text": "Move right to the black-canopy normalization station to put measurements on the same scale."
      },
      {
        "id": "nuri_correlation_heatmap",
        "kind": "lesson",
        "text": "Visit Nuri at the blue correlation gate: darker cells mean stronger relationships."
      },
      {
        "id": "nuri_gene_heatmap",
        "kind": "lesson",
        "text": "Read gene-expression colors with Qamar at the gene heatmap stall before jumping to PCA or UMAP."
      },
      {
        "id": "safiya_clustering",
        "kind": "lesson",
        "text": "Use Layla's UMAP market stop to explore neighborhoods and clusters."
      },
      {
        "id": "idris_pca",
        "kind": "lesson",
        "text": "Check PCA at the evidence hall for sample structure and batch effects."
      },
      {
        "id": "mira_final",
        "kind": "lesson",
        "text": "Use Mira's final promenade lesson to read volcano plots before entering the Grand Hall."
      },
      {
        "id": "sultan_finale",
        "kind": "lesson",
        "text": "Approach the palace doors and enter the Grand Hall for the integrated challenge."
      }
    ],
    "lessonOrder": [
      "rafiq_start",
      "lina_central_tendency",
      "omar_outliers",
      "idris_standard_deviation",
      "safiya_normalization",
      "nuri_correlation_heatmap",
      "nuri_gene_heatmap",
      "safiya_clustering",
      "idris_pca",
      "mira_final",
      "sultan_finale"
    ],
    "checkpoints": [
      "rafiq_start",
      "lina_central_tendency",
      "omar_outliers",
      "idris_standard_deviation",
      "safiya_normalization",
      "nuri_correlation_heatmap",
      "nuri_gene_heatmap",
      "safiya_clustering",
      "idris_pca",
      "mira_final",
      "sultan_finale"
    ],
    "panorama": "",
    "segments": [
      {
        "label": "Lesson 1: Start with the Question",
        "subtitle": "Ask the data question before choosing a graph or reading evidence.",
        "bg": "assets/story1/story1_panel_00_start.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 2: Central Tendency",
        "subtitle": "Central tendency: mean, median, and mode get a quiet teaching space.",
        "bg": "assets/story1/story1_panel_01_empty.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 3: Outliers and Skew",
        "subtitle": "See how strange values can pull the mean and skew the story.",
        "bg": "assets/story1/story1_panel_02_red_training_stall.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 4: Standard Deviation",
        "subtitle": "Measure how far values spread around the center.",
        "bg": "assets/story1/story1_panel_03_spread_shop.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 5: Normalization",
        "subtitle": "Put each value into its own range so comparisons are fairer.",
        "bg": "assets/story1/story1_panel_04_normalization_canopy.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 6: Correlation Heatmaps",
        "subtitle": "Use a correlation matrix and colors to compare variable relationships.",
        "bg": "assets/story1/story1_panel_05_correlation_gate.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 7: Gene Expression Heatmaps",
        "subtitle": "Rows are genes, columns are samples, and color shows gene activity.",
        "bg": "assets/story1/story1_panel_06_gene_heatmap_stall.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 8: UMAP and Clustering",
        "subtitle": "Use neighborhoods of similar dots as clues, then label them with evidence.",
        "bg": "assets/story1/story1_panel_07_umap_market.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 9: PCA and Batch Effects",
        "subtitle": "Summarize major variation and check whether patterns are biological or technical.",
        "bg": "assets/story1/story1_panel_08_pca_evidence_hall.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 10: Volcano Plots",
        "subtitle": "Combine effect size with statistical evidence to choose follow-up genes.",
        "bg": "assets/story1/story1_panel_09_final_promenade.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      },
      {
        "label": "Lesson 11: Final Evidence Story",
        "subtitle": "Combine the lesson clues into one careful evidence story.",
        "bg": "assets/story1/story1_panel_10_grand_hall.png",
        "lanes": [
          {
            "x": 0,
            "y": 0.742,
            "w": 1,
            "h": 0.045
          }
        ],
        "blockers": [],
        "occluders": []
      }
    ],
    "foregrounds": [
      {
        "id": "story1_edge_01",
        "type": "coastalPalm",
        "img": "assets/story1/story1_edge_palm_cluster.png",
        "tint": "story1",
        "seg": 0,
        "x": 1,
        "y": 0.797,
        "scale": 0.76,
        "side": "left",
        "anchor": 543
      },
      {
        "id": "story1_edge_12",
        "type": "coastalPalm",
        "img": "assets/story1/story1_edge_palm_cluster.png",
        "tint": "story1",
        "seg": 1,
        "x": 1,
        "y": 0.797,
        "scale": 0.76,
        "side": "left",
        "anchor": 543
      },
      {
        "id": "story1_panel_01_boat",
        "type": "image",
        "img": "assets/story1/story1_panel_01_boat_foreground.png",
        "seg": 1,
        "x": 0.5,
        "y": 1.2,
        "height": 527,
        "anchorX": 0.5,
        "anchorY": 1,
        "alpha": 1,
        "shadow": false,
        "smoothing": false
      },
      {
        "id": "story1_edge_23",
        "type": "coastalPalm",
        "img": "assets/story1/story1_edge_palm_cluster.png",
        "tint": "story1",
        "seg": 2,
        "x": 1,
        "y": 0.797,
        "scale": 0.76,
        "side": "left",
        "anchor": 543
      },
      {
        "id": "story1_edge_34",
        "type": "coastalPalm",
        "img": "assets/story1/story1_edge_palm_cluster.png",
        "tint": "story1",
        "seg": 3,
        "x": 1,
        "y": 0.797,
        "scale": 0.76,
        "side": "left",
        "anchor": 543
      },
      {
        "id": "story1_edge_56",
        "type": "coastalPalm",
        "img": "assets/story1/story1_edge_palm_cluster.png",
        "tint": "story1",
        "seg": 5,
        "x": 1,
        "y": 0.797,
        "scale": 0.76,
        "side": "left",
        "anchor": 543
      },
      {
        "id": "story1_edge_67",
        "type": "coastalPalm",
        "img": "assets/story1/story1_edge_palm_cluster.png",
        "tint": "story1",
        "seg": 6,
        "x": 1,
        "y": 0.797,
        "scale": 0.76,
        "side": "left",
        "anchor": 543
      },
      {
        "id": "story1_edge_78",
        "type": "coastalPalm",
        "img": "assets/story1/story1_edge_palm_cluster.png",
        "tint": "story1",
        "seg": 7,
        "x": 1,
        "y": 0.797,
        "scale": 0.76,
        "side": "left",
        "anchor": 543
      },
      {
        "id": "story1_edge_89",
        "type": "coastalPalm",
        "img": "assets/story1/story1_edge_palm_cluster.png",
        "tint": "story1",
        "seg": 8,
        "x": 1,
        "y": 0.797,
        "scale": 0.76,
        "side": "left",
        "anchor": 543
      },
      {
        "id": "story1_edge_910",
        "type": "coastalPalm",
        "img": "assets/story1/story1_edge_palm_cluster.png",
        "tint": "story1",
        "seg": 9,
        "x": 1,
        "y": 0.797,
        "scale": 0.76,
        "side": "left",
        "anchor": 543
      }
    ],
    "ambientActors": [
      {
        "id": "bird_open_promenade",
        "kind": "bird",
        "img": "assets/sprites/ambient/bird_sheet.png",
        "seg": 2,
        "x": 0.505,
        "y": 0.44,
        "scale": 0.39,
        "frames": 4,
        "speed": 2.2,
        "shadow": false,
        "interactive": true,
        "title": "Toucan Lookout",
        "blurb": "A bright toucan watches the route from above the market tent.",
        "prompt": "E Listen",
        "actionVerb": "Listen",
        "interactionDy": 160,
        "interactionRadius": 185,
        "soundSrc": "assets/audio/animals/toucan_squawk.mp3",
        "soundVolume": 0.5,
        "interactionText": "Squawk! Look closely before you choose a graph.",
        "speechMs": 3600,
        "bubbleDy": -92,
        "bubbleMaxWidth": 290
      },
      {
        "id": "camel_normalization_canopy",
        "kind": "camel",
        "img": "assets/sprites/ambient/camel_sheet.png",
        "seg": 4,
        "x": 0.97,
        "y": 0.768,
        "scale": 1.29,
        "frames": 4,
        "speed": 0.9,
        "interactive": true,
        "title": "Caravan Camel",
        "blurb": "The camel waits beside the normalization route with a noisy reminder.",
        "prompt": "E Listen",
        "actionVerb": "Listen",
        "interactionRadius": 180,
        "soundSrc": "assets/audio/animals/camel.mp3",
        "soundVolume": 0.5,
        "interactionText": "",
        "speechMs": 3400,
        "bubbleAnchorY": 0.1,
        "bubbleDy": -18,
        "bubbleMaxWidth": 300
      },
      {
        "id": "elephant_final_promenade",
        "kind": "elephant",
        "img": "assets/sprites/ambient/elephant_sheet.png",
        "seg": 9,
        "x": 0.67,
        "y": 0.768,
        "scale": 1.35,
        "frames": 10,
        "speed": 0.018,
        "interactive": true,
        "title": "Royal Elephant",
        "blurb": "The elephant guards the later evidence path and remembers the big pattern.",
        "prompt": "E Listen",
        "actionVerb": "Listen",
        "interactionRadius": 230,
        "soundSrc": "assets/audio/animals/elephant.mp3",
        "soundVolume": 0.5,
        "interactionText": "",
        "speechMs": 4200,
        "bubbleAnchorY": 0.08,
        "bubbleDy": -18,
        "bubbleMaxWidth": 310
      }
    ],
    "stageActors": [
      {
        "id": "sultan_guard_left",
        "kind": "guard",
        "spriteImg": "assets/props/sultan_guard.png",
        "spriteScale": 0.82,
        "frames": 1,
        "speed": 0,
        "seg": 10,
        "x": 0.635,
        "y": 0.695,
        "flip": false,
        "approachSoundSrc": "assets/audio/story1/guards.mp3",
        "approachSoundVolume": 0.5,
        "approachSoundRadius": 260,
        "approachSoundCooldownMs": 9000,
        "approachSoundWhen": "story1_before_final_quizzes"
      },
      {
        "id": "sultan_guard_right",
        "kind": "guard",
        "spriteImg": "assets/props/sultan_guard.png",
        "spriteScale": 0.82,
        "frames": 1,
        "speed": 0,
        "seg": 10,
        "x": 0.785,
        "y": 0.695,
        "flip": true,
        "approachSoundSrc": "assets/audio/story1/guards.mp3",
        "approachSoundVolume": 0.5,
        "approachSoundRadius": 260,
        "approachSoundCooldownMs": 9000,
        "approachSoundWhen": "story1_before_final_quizzes"
      }
    ],
    "hotspots": [
      {
        "id": "sinbad_intro",
        "kind": "hidden",
        "npcKey": "sinbad",
        "seg": 0,
        "x": -1,
        "y": 0.735,
        "icon": "🧿",
        "title": "Sinbad the Story Scholar",
        "prompt": "E Talk",
        "conceptKey": "overview",
        "blurb": "Sinbad reopens the training route and explains how this city journey teaches bioinformatics one stop at a time.",
        "detail": "Start with context, then continue right to meet the concept teachers along the waterfront route."
      },
      {
        "id": "rafiq_start",
        "kind": "teacher",
        "npcKey": "rafiq",
        "spriteImg": "assets/props/mentor_rafiq_v121.png",
        "spriteScale": 0.74,
        "frames": 1,
        "speed": 0.12,
        "seg": 0,
        "x": 0.78,
        "y": 0.695,
        "noteLift": 244,
        "faceLeft": true,
        "icon": "✨",
        "conceptKey": "overview",
        "title": "Prince-Professor Rafiq Sunspire",
        "prompt": "E Talk",
        "quote": "“Every lesson starts with the right question.”",
        "blurb": "Rafiq introduces a beginner-friendly question-first toolkit in Lesson 1.",
        "detail": "Rafiq frames the route: start with the question, then choose a simple picture type and support it with evidence."
      },
      {
        "id": "lina_central_tendency",
        "kind": "teacher",
        "npcKey": "basim",
        "spriteImg": "assets/sprites/teachers/basim.png",
        "spriteScale": 0.74,
        "frames": 1,
        "speed": 0,
        "seg": 1,
        "x": 0.7,
        "y": 0.695,
        "noteLift": 234,
        "faceLeft": true,
        "icon": "⚖️",
        "conceptKey": "central_tendency",
        "title": "Basim Numbersage",
        "prompt": "E Train",
        "quote": "“Find the center before you chase the pattern.”",
        "blurb": "Basim teaches mean, median, and mode on the quiet promenade.",
        "detail": "This stop makes central tendency concrete: the mean is the average, the median is the middle, and the mode is the most frequent value."
      },
      {
        "id": "omar_outliers",
        "kind": "teacher",
        "npcKey": "dalia",
        "spriteImg": "assets/sprites/teachers/dalia.png",
        "spriteScale": 0.74,
        "frames": 1,
        "speed": 0,
        "seg": 2,
        "x": 0.3,
        "y": 0.695,
        "noteLift": 232,
        "faceLeft": false,
        "icon": "⚠️",
        "conceptKey": "outliers",
        "title": "Dalia Storyweaver",
        "prompt": "E Train",
        "quote": "“One strange value can pull the story off course.”",
        "blurb": "Dalia shows how outliers and skew can change the mean more than the median.",
        "detail": "This stop uses a number line and a heart-rate baseline example to show why median can be more robust when extreme values appear."
      },
      {
        "id": "idris_standard_deviation",
        "kind": "teacher",
        "npcKey": "farid",
        "spriteImg": "assets/sprites/teachers/farid.png",
        "spriteScale": 0.74,
        "frames": 1,
        "speed": 0,
        "seg": 3,
        "x": 0.5,
        "y": 0.695,
        "noteLift": 234,
        "faceLeft": true,
        "icon": "📏",
        "conceptKey": "standard_deviation",
        "title": "Farid Compasskeeper",
        "prompt": "E Train",
        "quote": "“The center is not enough. Measure the spread.”",
        "blurb": "Farid teaches standard deviation as the typical distance from the center in Lesson 4.",
        "detail": "This stop compares tight values with spread-out values and connects variability to precision-medicine signals."
      },
      {
        "id": "safiya_normalization",
        "kind": "teacher",
        "npcKey": "safiya",
        "spriteImg": "assets/props/mentor_safiya_v121.png",
        "spriteScale": 0.74,
        "frames": 1,
        "speed": 0.12,
        "seg": 4,
        "x": 0.3,
        "y": 0.695,
        "noteLift": 235,
        "faceLeft": false,
        "icon": "📐",
        "conceptKey": "normalization",
        "title": "Safiya Caravanstar",
        "prompt": "E Train",
        "quote": "“Different rulers need one fair scale.”",
        "blurb": "Safiya teaches normalization so different biomedical measurements can be compared fairly.",
        "detail": "This stop uses age, cholesterol, and heart-rate values to show why min-max normalization puts values between 0 and 1."
      },
      {
        "id": "nuri_correlation_heatmap",
        "kind": "teacher",
        "npcKey": "nuri",
        "spriteImg": "assets/props/mentor_nuri_v121.png",
        "spriteScale": 0.74,
        "frames": 1,
        "speed": 0.12,
        "seg": 5,
        "x": 0.5,
        "y": 0.695,
        "noteLift": 224,
        "faceLeft": true,
        "icon": "🔗",
        "conceptKey": "correlation_heatmap",
        "title": "Nuri Lanternforge",
        "prompt": "E Train",
        "quote": "“Dark cells show strong relationships.”",
        "blurb": "Nuri teaches correlation heatmaps in Lesson 6.",
        "detail": "This stop turns a correlation matrix into colors and asks learners to find which variables move together."
      },
      {
        "id": "nuri_gene_heatmap",
        "kind": "teacher",
        "npcKey": "qamar",
        "spriteImg": "assets/sprites/teachers/qamar.png",
        "spriteScale": 0.72,
        "frames": 1,
        "speed": 0,
        "seg": 6,
        "x": 0.5,
        "y": 0.695,
        "noteLift": 224,
        "faceLeft": true,
        "icon": "🧬",
        "conceptKey": "gene_heatmap",
        "title": "Professor Qamar Starwatch",
        "prompt": "E Train",
        "quote": "“Rows are genes; colors tell the signal.”",
        "blurb": "Qamar teaches gene-expression heatmaps across samples and treatment conditions.",
        "detail": "This stop focuses on gene rows, sample columns, and expression colors: up-regulated, down-regulated, or unchanged."
      },
      {
        "id": "safiya_clustering",
        "kind": "teacher",
        "npcKey": "layla",
        "spriteImg": "assets/sprites/teachers/layla_story1.png",
        "spriteScale": 0.74,
        "frames": 1,
        "speed": 0,
        "seg": 7,
        "x": 0.5,
        "y": 0.695,
        "noteLift": 234,
        "faceLeft": false,
        "icon": "🧭",
        "conceptKey": "umap",
        "title": "Layla Bloomweaver",
        "prompt": "E Train",
        "quote": "“Every dot has a neighbor.”",
        "blurb": "Layla teaches UMAP neighborhoods in Lesson 8 after learners understand center, spread, and normalization.",
        "detail": "This stop focuses on UMAP: each dot is a cell or sample, nearby dots are similar, and clusters need annotation before they become biology."
      },
      {
        "id": "idris_pca",
        "kind": "teacher",
        "npcKey": "idris",
        "spriteImg": "assets/sprites/teachers/idris.png",
        "spriteScale": 0.74,
        "frames": 4,
        "speed": 0.08,
        "seg": 8,
        "x": 0.5,
        "y": 0.695,
        "noteLift": 236,
        "faceLeft": true,
        "icon": "📘",
        "conceptKey": "pca",
        "title": "Master Idris Quill",
        "prompt": "E Train",
        "quote": "“First, ask what separates.”",
        "blurb": "Idris teaches PCA, quality control, and batch awareness in Lesson 9.",
        "detail": "This stop connects PCA to quality control: if samples separate by collection day or machine, the pattern may be technical rather than biological."
      },
      {
        "id": "mira_final",
        "kind": "teacher",
        "npcKey": "mira",
        "spriteImg": "assets/sprites/teachers/mira.png",
        "spriteScale": 0.74,
        "frames": 4,
        "speed": 0.08,
        "seg": 9,
        "x": 0.34,
        "y": 0.695,
        "noteLift": 214,
        "faceLeft": true,
        "icon": "🌋",
        "conceptKey": "volcano",
        "title": "Captain Mira Tidewell",
        "prompt": "E Train",
        "quote": "“Read the mountain before you chase the spark.”",
        "blurb": "Mira teaches the volcano plot lesson in Lesson 10 before the final evidence story.",
        "detail": "This final stop covers volcano plots: large fold-change stretches left or right, stronger evidence rises upward, and the strongest hits deserve careful biological follow-up."
      },
      {
        "id": "sultan_gate",
        "kind": "door",
        "seg": 10,
        "x": 0.69,
        "y": 0.695,
        "noteLift": 238,
        "noteDX": 0,
        "icon": "👑",
        "conceptKey": "summary",
        "title": "Grand Hall Doors",
        "prompt": "E Enter",
        "quote": "“The Grand Hall awaits a prepared mind.”",
        "blurb": "The carved palace doors lead to Sultan Rafiq and the final integrated challenge.",
        "detail": "Step inside to meet Sultan Rafiq for the final integrated challenge."
      }
    ]
  }
};
