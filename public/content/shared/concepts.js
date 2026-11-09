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
    "correct": 0,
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
    "correct": 0,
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
    "correct": 0,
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
    "correct": 0,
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
    "correct": 0,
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
    "correct": 0,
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
    "correct": 0,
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
    "correct": 0,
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
    "correct": 0,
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
    "correct": 0,
    "hint": "One plot is never the whole story."
  }
};
