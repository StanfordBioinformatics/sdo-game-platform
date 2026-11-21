/* Original Story 1 content; local-edition projection. */
window.OMICS_SHARED_CONCEPTS = {
  "overview": {
    "title": "Bioinformatics Training Route",
    "lesson": "Walk the waterfront route and learn how scientists turn messy omics data into a trustworthy story. Each teacher gives you one visual tool and one simple question to check your understanding.",
    "question": "What is the best way to solve an omics mystery?",
    "options": [
      "Combine plots, statistics, metadata, and biology",
      "Trust one plot by itself",
      "Ignore sample labels"
    ],
    "answerSalt": "4199194f96e76850f119c6a9aeed8801",
    "answerHash": "2ef396b8eec9fde0539f8dbf88994a3450a40cc22a4066ddb4db3c894ba96df6",
    "hint": "One plot is a clue, not the whole story."
  },
  "heatmap": {
    "title": "Heatmaps",
    "lesson": "A heatmap turns a big table into colors. Rows are usually genes or features, columns are samples or cells, and color shows low-to-high values. The goal is to spot blocks: groups of genes or samples behaving together.",
    "question": "What is the main job of a heatmap?",
    "options": [
      "Show patterns across many genes and samples",
      "Prove causation automatically",
      "Replace statistics completely"
    ],
    "answerSalt": "bf0fcc89012bb923342b6d350d8190da",
    "answerHash": "2a6abc1fc707ec24d63afc5b9fb59e88ac358f718d9d8579576085804ba2e87f",
    "hint": "Look for color blocks and group structure."
  },
  "umap": {
    "title": "UMAP",
    "lesson": "UMAP makes a map of similarity. Each dot is usually a cell or sample. Nearby dots are more similar; far-away dots are less similar. UMAP is excellent for exploration, but the x and y axes are not literal biological measurements.",
    "question": "In a single-cell UMAP, what does one dot usually represent?",
    "options": [
      "One cell",
      "One gene pathway",
      "One hospital"
    ],
    "answerSalt": "b0894af4059185204d3ea0cd8b20ee32",
    "answerHash": "fa4b8ff93d7ae0c7199ab1b06ef9003b869adcf1e08405212e41df32e71aee79",
    "hint": "UMAP places many cells into neighborhoods."
  },
  "clustering": {
    "title": "Clustering",
    "lesson": "Clustering groups similar cells or samples. A cluster is only a starting point; you still need marker genes, metadata, and biology to name what each group means.",
    "question": "How should you label a cluster?",
    "options": [
      "Use marker genes and biological context",
      "Guess from the color alone",
      "Ignore metadata"
    ],
    "answerSalt": "cab2845787b2836ce7263dc494d7cdff",
    "answerHash": "bf4570abf44aaec1f2de44068964f96c543e54ab6633d8c055e5eeb22bb317bb",
    "hint": "Clusters need interpretation."
  },
  "pca": {
    "title": "PCA",
    "lesson": "PCA summarizes major directions of variation across samples. It is often used for quality control: do samples group by biology, or do they separate by technical factors like collection day, batch, or machine?",
    "question": "If samples separate by sequencing day on PCA, what should you suspect?",
    "options": [
      "A possible batch effect",
      "A guaranteed biological discovery",
      "A volcano plot hit"
    ],
    "answerSalt": "a3bffc56d1ae1e43f1f29faa7285d693",
    "answerHash": "9f5c937aa729ae20ac7647c7b8baf6be27ea5fc440dd2e1ababcea8f05fd5e0f",
    "hint": "PCA is a great QC lens."
  },
  "batch": {
    "title": "Batch Effects",
    "lesson": "A batch effect is a technical difference that can look like biology. Collection day, technician, reagent lot, machine, or clinic can all create patterns that need to be checked.",
    "question": "Why collect metadata?",
    "options": [
      "To detect technical and clinical confounders",
      "To make files larger",
      "To hide sample labels"
    ],
    "answerSalt": "dfad3dc410cd49f7f4abdb4255cc5379",
    "answerHash": "0b7d9209d997514bd06abd70c34509d4689b7da501e41d9a1b98e320161af1a1",
    "hint": "Metadata explains suspicious patterns."
  },
  "volcano": {
    "title": "Volcano Plot",
    "lesson": "A volcano plot compares size of change with strength of evidence. Points far left or right have large fold-changes. Points high up have stronger statistical evidence. The best hits are usually both far from center and high up.",
    "question": "Which genes are strongest volcano-plot hits?",
    "options": [
      "Far from center and high up",
      "Only centered genes",
      "Only the lowest points"
    ],
    "answerSalt": "068f1c2aea4a31c63b05ec6022808fb4",
    "answerHash": "568b0c576d9cee0ddcd04c49af0a088433d8bf1915e5f99cf00be7e22b70fad8",
    "hint": "Look for magnitude plus evidence."
  },
  "fdr": {
    "title": "FDR",
    "lesson": "When thousands of genes are tested, false positives happen. False discovery rate control helps keep the expected fraction of false discoveries under control.",
    "question": "Why adjust p-values in omics?",
    "options": [
      "Because many tests are performed",
      "Because plots need more colors",
      "Because genes are too small"
    ],
    "answerSalt": "8477c1c5d78eb7f6f25cc7e358dd4569",
    "answerHash": "d3a7e05de89ef169e42c00da52a1138007a88727b5166126d50a0db0bc152ef0",
    "hint": "Many tests inflate false positives."
  },
  "correlation": {
    "title": "Correlation",
    "lesson": "Correlation measures co-movement. It can suggest linked behavior, but it does not prove one thing causes another.",
    "question": "What does correlation near +1 mean?",
    "options": [
      "Two variables rise together",
      "One variable deletes the other",
      "No relationship"
    ],
    "answerSalt": "fc12e1dd2ddc3f34e705b329fe6e4f43",
    "answerHash": "3d727b43fd353e6238fb47bb77a7d28bd4e8c720777c4d3f3c91a566e8455d3b",
    "hint": "Positive correlation means same direction."
  },
  "summary": {
    "title": "Final Interpretation",
    "lesson": "A trustworthy omics story integrates visuals, statistics, metadata, patient context, and expert interpretation. If several clues agree, the story becomes stronger.",
    "question": "What is the strongest final conclusion?",
    "options": [
      "Integrate visuals, statistics, metadata, and biology",
      "Trust one plot blindly",
      "Ignore patient context"
    ],
    "answerSalt": "a262539afb73fdf4b2bab9a078d1b6ba",
    "answerHash": "efb51e9885e2f8dd2f153e251cdfac7e9960771c1f5e0b505aa1263841860e17",
    "hint": "One plot is never the whole story."
  }
};
