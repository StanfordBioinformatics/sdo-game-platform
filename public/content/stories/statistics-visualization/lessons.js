/* Original Story 1 content; local-edition projection. */
window.OMICS_LESSON_MODULES = {
  "rafiq_start": {
    "concept": "toolkit",
    "teacher": "Rafiq",
    "title": "Lesson 1: Start with the Question",
    "short": "Start with a simple question, then choose a picture that helps you compare, group, or spot what stands out.",
    "concepts": [
      "Question first",
      "Compare",
      "Group",
      "Spot what stands out",
      "Evidence"
    ],
    "scaffold": [
      [
        "Start with the question",
        "Before picking a picture, ask what you want to know. Are you comparing two things, grouping similar things, or trying to spot something unusual?"
      ],
      [
        "Choose a picture with a clear job",
        "Some pictures help you compare values or group similar things. Learn the picture job first; the chart name can come later."
      ],
      [
        "Spot what stands out",
        "After you know the job, look for the value, dot, group, or pattern that looks different from the rest. Ask whether it is truly unusual or just a label/context issue."
      ],
      [
        "Use the picture as evidence",
        "A picture helps you organize what you see. Then you still check labels, context, and simple evidence before making a claim."
      ]
    ],
    "bullets": [
      "Start with what you want to learn, not with a fancy chart name.",
      "A good picture helps you compare, group, or spot what stands out.",
      "Spot what stands out, then use labels, context, and evidence to explain what you see."
    ],
    "questions": [
      {
        "prompt": "Before choosing a graph, what comes first?",
        "choices": [
          "Pick a chart name",
          "Ask the data question",
          "Choose the brightest colors"
        ],
        "answerSalt": "15fefb26732152b6059b14d126408d34",
        "answerHash": "2d85c4369a6877010a15538de6395f86ea506a02555208e03c80f9ddc276d71a",
        "hint": "The question comes first."
      },
      {
        "prompt": "What should a good graph help you do?",
        "choices": [
          "See useful patterns",
          "Hide unusual values",
          "Skip labels and units"
        ],
        "answerSalt": "4c15b8db7c46a4cb591d4b8660250717",
        "answerHash": "fc17df9ba61be916f2fdfc978c40b76f3a0ee889dd7a2c1de07201dc40b7c53f",
        "hint": "A graph should make useful patterns easier to see."
      },
      {
        "prompt": "A graph looks dramatic. What should you check next?",
        "choices": [
          "The title font",
          "Only the colors",
          "Labels, units, and context"
        ],
        "answerSalt": "e5c67e0452155c0d63350ba0e432aef0",
        "answerHash": "a66d9b1c4138b09c08571825d27aa55923708549753c4aaa0c3091aa6e956bca",
        "hint": "Evidence needs labels, units, and context."
      }
    ]
  },
  "lina_central_tendency": {
    "concept": "central_tendency",
    "teacher": "Basim Numbersage",
    "portrait": "assets/portraits/teachers/basim.png",
    "title": "Lesson 2: Central Tendency",
    "short": "Mean, median, and mode are three ways to describe a typical value. Mean is the average, median is the middle after sorting, and mode is the most common value. Choose the center that fits the question and the data.",
    "concepts": [
      "Mean",
      "Median",
      "Mode",
      "Baseline",
      "Choose center"
    ],
    "scaffold": [
      [
        "What center means",
        "A center measure is one number that helps describe the usual middle area of a group of values. Mean, median, and mode are three different center tools."
      ],
      [
        "Mean: average / balance point",
        "Add all values and divide by how many values you have. The mean uses every value, so one very high or low value can pull it."
      ],
      [
        "Median: middle after sorting",
        "Sort the values from low to high. The median is the middle value, or the average of the two middle values when there is an even count."
      ],
      [
        "Mode: most common value",
        "The mode is the value that appears most often. Some datasets have no mode, and some have more than one mode."
      ],
      [
        "Choose the right center",
        "Use the mean when every value should help set the balance. Use the median when spikes, skew, or outliers might pull the mean. Use the mode when the most common value or category matters."
      ],
      [
        "Wearable baseline example",
        "Most resting heart-rate days may be near 70-74, but one unusual spike can pull the mean upward. The median better shows the usual day because it stays near the middle of the ordered list."
      ]
    ],
    "bullets": [
      "Mean = average: add the values and divide by the count. It uses every value, so extremes can pull it.",
      "Median = middle after sorting. It is often safer for baselines when there are spikes, skew, or outliers.",
      "Mode = most common value. It is useful when repeated values or categories matter; there may be no mode or more than one mode.",
      "Choose the center measure based on the question, not by habit."
    ],
    "questions": [
      {
        "prompt": "What is the mean?",
        "choices": [
          "Middle after sorting",
          "Sum divided by count",
          "Most common value"
        ],
        "answerSalt": "2a9d363f3396ea7a3d024fe1e9e380ed",
        "answerHash": "81866b52046547ec59162fd7d7d0d36e9e1480da3c067263be642679067c52f5",
        "hint": "Add the values, then divide by how many values there are."
      },
      {
        "prompt": "Why is the median useful when one reading is extreme?",
        "choices": [
          "It becomes the maximum",
          "It measures color",
          "It resists one spike"
        ],
        "answerSalt": "c49433f4b635399bb4b211a115a30654",
        "answerHash": "053efd77f9cdf02a02c343932cf2b163086f1142bdc5d50006b97c97d0fa0358",
        "hint": "The median stays near the middle after sorting."
      },
      {
        "prompt": "For 4, 4, 6, 7, 7, 7, what is the mode?",
        "choices": [
          "7",
          "6",
          "5.83"
        ],
        "answerSalt": "93512be2c9eab0b884f17eb69c52f6b7",
        "answerHash": "6972db0f44093290563ed0ac72abca45046fc9c310a9a9a556533303336f545a",
        "hint": "The mode is the value that appears most often."
      },
      {
        "prompt": "Which center tells the most common value or category?",
        "choices": [
          "Mean",
          "Mode",
          "Range"
        ],
        "answerSalt": "978477501a7aca748f97f035ab439946",
        "answerHash": "2788b1aac79e5ec0e821b585eee6ceee55e374ffc5653deb5c4be0bcca2737e3",
        "hint": "Mode means most common."
      }
    ]
  },
  "omar_outliers": {
    "concept": "outliers",
    "teacher": "Dalia Storyweaver",
    "portrait": "assets/portraits/teachers/dalia.png",
    "title": "Lesson 3: Outliers and Skew",
    "short": "An outlier is a value far from the rest of the data. Outliers can pull the mean, but they should be investigated before deciding whether they are an error, a technical artifact, or a real signal.",
    "concepts": [
      "Outliers",
      "Skew",
      "Mean shift",
      "Robust center"
    ],
    "scaffold": [
      [
        "Start with a balanced set",
        "When values are balanced, mean and median usually sit close together."
      ],
      [
        "Add one strange value",
        "A very large or very small value is called an outlier. Because the mean uses every value, the outlier can pull the mean toward it."
      ],
      [
        "Watch the median",
        "The median usually changes less because it depends on the middle position after sorting, not on the exact size of the extreme value."
      ],
      [
        "Define skew",
        "Skew means the data is stretched more to one side. A high outlier can make the right side stretch longer."
      ],
      [
        "Bring it together",
        "A big gap between mean and median suggests the data may be skewed or may contain an outlier, so inspect the data more carefully."
      ]
    ],
    "bullets": [
      "Outliers are extreme values compared with the rest of the dataset; they can be errors, artifacts, or important real signals.",
      "Skew means the distribution is pulled more strongly to one side.",
      "Checking mean, median, labels, and context together helps detect strange data before you remove it or use it."
    ],
    "questions": [
      {
        "prompt": "Which measure is usually pulled more by a large outlier?",
        "choices": [
          "Median",
          "Mean",
          "Mode"
        ],
        "answerSalt": "82d7555e2b83f7b68ca6d7959d0733cc",
        "answerHash": "612ea58166a9245547c2d0ef275bf255d6b7633768c4a1ae58af5a31f001b4ed",
        "hint": "The mean uses every value, so extreme values can pull it."
      },
      {
        "prompt": "A large gap between mean and median may signal...",
        "choices": [
          "Skew or outliers",
          "No spread",
          "A missing title"
        ],
        "answerSalt": "080b2bf2fffcb187499d78c2bf912449",
        "answerHash": "f0ab6127440f8c51d1f4be166baeec59aab2c5717254c67df7c45b95c74ec35d",
        "hint": "Outliers and skew can pull the mean away from the median."
      },
      {
        "prompt": "A sudden wearable spike should first be...",
        "choices": [
          "Used as the baseline",
          "Copied to all samples",
          "Checked for quality"
        ],
        "answerSalt": "ceee74b6278937cfe11171768812cfe2",
        "answerHash": "9a595a6be47078744c51ea4390515457f80f0bfa717df21ee9a35835c1caf464",
        "hint": "Investigate strange readings before trusting or deleting them."
      }
    ]
  },
  "idris_standard_deviation": {
    "concept": "standard_deviation",
    "teacher": "Farid Compasskeeper",
    "portrait": "assets/portraits/teachers/farid.png",
    "title": "Lesson 4: Standard Deviation",
    "short": "Standard deviation describes the usual distance of values from the mean.",
    "concepts": [
      "Spread",
      "Deviation",
      "Variance",
      "Comparison"
    ],
    "scaffold": [
      [
        "The center is not enough",
        "Two datasets can share the same mean but have very different spread. Spread means how wide or narrow the values are."
      ],
      [
        "Define deviation",
        "A deviation is how far a value is from the mean. If the mean is 10, then 8 has a deviation of -2 and 12 has a deviation of +2."
      ],
      [
        "Tight vs wide data",
        "Small standard deviation means values cluster close to the mean; large standard deviation means values spread out."
      ],
      [
        "Why square deviations?",
        "Positive and negative deviations can cancel each other out. Squaring makes both count as distance. The square root then turns the result back into a normal distance, such as beats per minute instead of squared beats."
      ],
      [
        "Define z-score",
        "A z-score tells how far one value is from the mean using standard deviation units. For example, z = +2 means the value is two standard deviations above the mean."
      ],
      [
        "Later tools",
        "QC means quality control, or checking data for problems before trusting conclusions. Z-scores and QC come later; here the key idea is distance from the mean."
      ]
    ],
    "bullets": [
      "Standard deviation is a common measure of variability, which means how much values differ.",
      "A deviation is a value minus the mean.",
      "A z-score says how many standard deviations a value is from the mean."
    ],
    "questions": [
      {
        "prompt": "What does standard deviation describe?",
        "choices": [
          "Common category",
          "Spread around the mean",
          "Sample name"
        ],
        "answerSalt": "6c316c50c3d04186142e23dea010786d",
        "answerHash": "ac9d56ec000bfadfeb76dc1eb3b3dc5e5afbbfadadf100641151e38e581d9ef6",
        "hint": "Standard deviation measures typical distance from the mean."
      },
      {
        "prompt": "Both sets average 100. Which has larger spread?",
        "choices": [
          "[99, 100, 101]",
          "They are equal",
          "[0, 100, 200]"
        ],
        "answerSalt": "27481de4807fb8db5154457e6acc1eaf",
        "answerHash": "2b742444c4d11298f7641de509cdab6902a4844267465f325ad7705e2ee58615",
        "hint": "The set with values farther from 100 has the larger spread."
      },
      {
        "prompt": "What does a z-score show?",
        "choices": [
          "Distance in SD units",
          "Raw value label",
          "Most common category"
        ],
        "answerSalt": "eba7ca9f9237eba4a8cc8b570cade26e",
        "answerHash": "976b51b7a0e36f3b0090b4a8c38138809f22f93ebe1839fe5addcaadb83c8d14",
        "hint": "A z-score counts how many standard deviations away a value is."
      },
      {
        "prompt": "Why square deviations?",
        "choices": [
          "Stop plus/minus canceling",
          "Find the mode",
          "Remove labels"
        ],
        "answerSalt": "100eddbfcadceb438466ece49ead393c",
        "answerHash": "21019c76c64197639ed30608208cdc6724b72b4344fb70bf3b4aaac6148481a6",
        "hint": "Squaring prevents negative and positive distances from canceling."
      }
    ]
  },
  "safiya_normalization": {
    "concept": "normalization",
    "teacher": "Safiya Scalekeeper",
    "portrait": "assets/props/mentor_safiya_v121.png",
    "title": "Lesson 5: Normalization",
    "short": "Normalization puts each measurement into its position within its own range, often on a shared 0-to-1 scale, so values can be compared more fairly.",
    "concepts": [
      "Scale",
      "Range",
      "Min-max",
      "0 to 1",
      "Fair comparison"
    ],
    "scaffold": [
      [
        "Different rulers cause trouble",
        "Age, cholesterol, heart rate, and gene counts can have very different units and ranges, so the biggest raw number is not automatically the most important."
      ],
      [
        "Define range",
        "First find the smallest and largest values. The range is the distance between them: largest value minus smallest value."
      ],
      [
        "Normalize to 0 to 1",
        "One kind of normalization, min-max normalization, moves each value onto a 0-to-1 scale, where the smallest becomes 0 and the largest becomes 1."
      ],
      [
        "Step-by-step example",
        "For 40, 55, and 70, the range is 70 - 40 = 30. The value 40 becomes (40 - 40) / 30 = 0. The value 55 becomes (55 - 40) / 30 = 0.50. The value 70 becomes (70 - 40) / 30 = 1."
      ],
      [
        "Bring it together",
        "Normalization does not make bad data good, and one extreme value can distort simple min-max scaling. It makes fair comparison possible only after labels, missing values, outliers, and batch effects are checked. A batch effect is a difference caused by how or when data was processed, not by the biology being studied."
      ]
    ],
    "bullets": [
      "Range means largest value minus smallest value.",
      "Min-max normalization is one common 0-to-1 scaling method; check for extreme values that can stretch the scale.",
      "It helps compare variables measured in different units or magnitudes."
    ],
    "questions": [
      {
        "prompt": "Why normalize age, cholesterol, and heart rate?",
        "choices": [
          "They use different scales",
          "They have the same unit",
          "It removes every outlier"
        ],
        "answerSalt": "9773e53cfb317a422b1c54fa4547dd13",
        "answerHash": "64b3535805684b44008f1775834a0d68d80d1132e27b306d8eb2753a1c99a65b",
        "hint": "Normalization helps compare values that use different units or ranges."
      },
      {
        "prompt": "In min-max normalization, the minimum becomes...",
        "choices": [
          "The mean",
          "0",
          "1"
        ],
        "answerSalt": "511ce87958149d2b09902d6c0f33e7af",
        "answerHash": "67baab6da70c3e5386b5b3b1b9ce8ae943897aa066e152d919254149409413b1",
        "hint": "The smallest value maps to 0."
      },
      {
        "prompt": "Which min-max result matches 40, 55, 70?",
        "choices": [
          "1, 0.5, 0",
          "40, 55, 70",
          "0, 0.5, 1"
        ],
        "answerSalt": "da2417738786b383de70cfa4754349c1",
        "answerHash": "9a60c72d25f219bfda6b5e77924bf3358120a314a2c4e0dbd60e3b51ddcce995",
        "hint": "40 is the minimum, 70 is the maximum, and 55 is halfway."
      }
    ]
  },
  "nuri_correlation_heatmap": {
    "concept": "correlation_heatmap",
    "teacher": "Nuri Lanternforge",
    "portrait": "assets/portraits/teachers/nuri.png",
    "title": "Lesson 6: Correlation Heatmaps",
    "short": "A correlation matrix compares every variable with every other variable using scores from −1 to +1, then a heatmap turns those scores into color.",
    "concepts": [
      "Correlation",
      "Matrix",
      "Rows and columns",
      "Diagonal",
      "Relationships"
    ],
    "scaffold": [
      [
        "Start with pairs",
        "Correlation compares two variables at a time and asks whether they move together strongly, weakly, or not at all across the same samples."
      ],
      [
        "Calculate one relationship score",
        "A correlation value is a relationship score from -1 to +1. It is not a raw value and it is not a min-max normalized value."
      ],
      [
        "Build a matrix",
        "A correlation matrix is a table that compares every variable with every other variable. The same variable names appear in the rows and columns, and each cell is a correlation score."
      ],
      [
        "Turn the matrix into color",
        "A heatmap turns correlation scores into colors so strong and weak relationships are easier to scan."
      ],
      [
        "Read a small example",
        "Find the strong cell, read the row label and column label, then explain the relationship carefully."
      ],
      [
        "Remember the limit",
        "Correlation is a clue about association, not proof that one variable causes another."
      ]
    ],
    "bullets": [
      "A matrix is a table with rows and columns.",
      "The diagonal compares each variable with itself, so it is usually 1.00.",
      "Correlation is a clue, not proof of cause."
    ],
    "questions": [
      {
        "prompt": "What is a correlation matrix for?",
        "choices": [
          "Naming samples",
          "Comparing variable pairs",
          "Counting rows only"
        ],
        "answerSalt": "6e73f7750554855ad2d6bff7baf8d9a8",
        "answerHash": "60087ccfccf1a88c5689ea4da53517684891548d5d687c97e2c365edbc35901b",
        "hint": "A correlation matrix compares variables with each other."
      },
      {
        "prompt": "What do correlation matrix numbers usually show?",
        "choices": [
          "Raw ages only",
          "Patient IDs",
          "Relationship scores"
        ],
        "answerSalt": "848d52e17fbf2dffefd84ed38db2958d",
        "answerHash": "42efe2ce423875c046e3ad9a9fe6512fcd9bfc3826af7eadcc983c634de7ae7c",
        "hint": "Correlation values describe relationship strength and direction."
      },
      {
        "prompt": "Why is the diagonal often 1.00?",
        "choices": [
          "A variable matches itself",
          "All variables are unrelated",
          "The legend is missing"
        ],
        "answerSalt": "5ea86ae5d14daf65a0ab64dfa0061be9",
        "answerHash": "cd8919686816b6b148a1426289266c504ed8ea8d08205a3bf6c7fb656731bcff",
        "hint": "Each variable is perfectly correlated with itself."
      },
      {
        "prompt": "Does correlation alone prove causation?",
        "choices": [
          "No, it shows association",
          "Yes, always",
          "Only if the cell is red"
        ],
        "answerSalt": "75a87242dc200564055cde61e3d69e63",
        "answerHash": "e304441f53cc20fb25f183d6fc560d83a523e142fc3e95cabea22151d5cacad3",
        "hint": "Correlation shows association, not proof of cause."
      }
    ]
  },
  "nuri_gene_heatmap": {
    "concept": "gene_heatmap",
    "teacher": "Professor Qamar Starwatch",
    "portrait": "assets/portraits/teachers/qamar.png",
    "title": "Lesson 7: Gene Expression Heatmaps",
    "short": "Gene-expression heatmaps use rows, columns, and color to show how gene expression change across samples or treatment conditions.",
    "concepts": [
      "Rows",
      "Columns",
      "Expression color",
      "Metadata",
      "Biological patterns"
    ],
    "scaffold": [
      [
        "Define the parts first",
        "Rows are one type of item, such as genes or samples. Columns are another type of item, such as conditions or groups. Color shows the measured value, such as high or low expression."
      ],
      [
        "Rows and columns",
        "In many gene-expression heatmaps, rows are genes and columns are samples, cells, patients, time points, or treatments."
      ],
      [
        "Color shows expression change",
        "Each square shows whether a gene is higher, lower, or unchanged in a sample or condition. Always read the legend and ask whether the colors show raw, normalized, or relative values."
      ],
      [
        "Find blocks of genes",
        "A block of similar colors may suggest a real biological pattern, but it is only a clue, not proof."
      ],
      [
        "Check before trusting",
        "Check normalization, metadata, batch effects, and follow-up experiments before trusting the block. Metadata means labels about the sample, and batch effects are technical differences caused by processing groups."
      ]
    ],
    "bullets": [
      "Rows and columns tell you what is being compared.",
      "Color shows the value on this plot’s scale, not automatic importance; always read the color key.",
      "Blocks may suggest a real biological pattern, but they need context and follow-up."
    ],
    "questions": [
      {
        "prompt": "In a gene-expression heatmap, rows often show...",
        "choices": [
          "Genes",
          "P-values only",
          "Hospitals"
        ],
        "answerSalt": "cdef32c641b0ff915341992fd6d16eb6",
        "answerHash": "3605eb5edc2c7b7f272b5294c088899d159718fcfa482e3bc9829c20bfedcfaa",
        "hint": "Rows commonly list genes or features."
      },
      {
        "prompt": "Columns often show...",
        "choices": [
          "Single colors",
          "Final answers",
          "Samples or conditions"
        ],
        "answerSalt": "4beb5d5b5408a3b7a374f15b765ed9bb",
        "answerHash": "777a8eab15ad7dccafdb497a9b1bf30c2a787ae4a9f9df84ebec88dac949c2a4",
        "hint": "Columns are often samples, patients, treatments, or conditions."
      },
      {
        "prompt": "A block of similar colors may suggest...",
        "choices": [
          "A guaranteed cure",
          "A pattern to investigate",
          "Ignore metadata"
        ],
        "answerSalt": "679e5ed77846cc978942613b3f31a8ea",
        "answerHash": "0b7c8c92e06490d2f028fe85b8f91d44e8106c9495e02087a8d8f68c8ddecc28",
        "hint": "Heatmap blocks are clues that need labels, metadata, and follow-up checks."
      }
    ]
  },
  "safiya_clustering": {
    "concept": "umap",
    "teacher": "Layla Bloomweaver",
    "portrait": "assets/portraits/teachers/layla_story1.png",
    "title": "Lesson 8: UMAP and Clustering",
    "short": "UMAP places similar cells or samples near each other as an exploratory map, but the map still needs careful labeling and supporting evidence.",
    "concepts": [
      "Similarity",
      "UMAP",
      "Clusters",
      "Annotation"
    ],
    "scaffold": [
      [
        "Begin with similarity",
        "Start with a simple idea: items that behave similarly should end up near each other."
      ],
      [
        "Turn similarity into dots",
        "UMAP draws each cell or sample as one dot and tries to keep neighbors close."
      ],
      [
        "Read local neighborhoods",
        "Tight groups suggest possible neighborhoods of similar cells or samples, which is helpful for exploration but not proof by itself."
      ],
      [
        "Label clusters with evidence",
        "Use marker genes, sample labels, metadata, and biology to decide what a cluster means. A visible cluster is a clue; its name should come from evidence. Metadata means labels about the cells or samples, such as sample source or treatment."
      ],
      [
        "Do not over-read the axes",
        "UMAP axes are layout coordinates, not direct biological measurements."
      ]
    ],
    "bullets": [
      "UMAP is great for exploration after you understand the basic idea of similarity.",
      "One dot often means one cell in single-cell data.",
      "Cluster names should come from evidence such as marker genes, metadata, and sample labels, not color alone."
    ],
    "questions": [
      {
        "prompt": "In a single-cell UMAP, one dot usually means...",
        "choices": [
          "One gene",
          "One cell",
          "One p-value"
        ],
        "answerSalt": "ae8924c0907b1a8af726cf3d2c65d264",
        "answerHash": "873f2eb73cb6b2d30eb0eb6ac3c69906eca69c5c6e23ad8f8f497ee320a31166",
        "hint": "Single-cell plots usually draw one dot per cell."
      },
      {
        "prompt": "Nearby UMAP dots usually mean cells have...",
        "choices": [
          "Similar profiles",
          "Bigger labels",
          "Higher p-values"
        ],
        "answerSalt": "80fa87cead1a9d7fe01a30d6fe7cb3a5",
        "answerHash": "68070a484f0ec33fa49c970d0c73e74cf3dd386ec8fb74947a253b8e577a01be",
        "hint": "Nearby dots tend to have similar measured profiles."
      },
      {
        "prompt": "What supports a trustworthy cluster label?",
        "choices": [
          "Bright color",
          "UMAP-1 value",
          "Marker evidence"
        ],
        "answerSalt": "95224ca23421e913a843a3bc812cd15e",
        "answerHash": "92a280fbec516b4977e26b561ef214e13653efabbe1f9e600df405310680e1ed",
        "hint": "Cluster names need marker genes and biological context."
      }
    ]
  },
  "idris_pca": {
    "concept": "pca",
    "teacher": "Idris",
    "portrait": "assets/portraits/teachers/idris_modal.png",
    "title": "Lesson 9: PCA and Batch Effects",
    "short": "PCA summarizes the biggest patterns of variation so you can ask whether the structure looks biological, technical, or quality-related. QC means quality control: checking data for problems before trusting conclusions.",
    "concepts": [
      "PCA",
      "Quality control",
      "Batch effects",
      "Metadata"
    ],
    "scaffold": [
      [
        "Compress the table",
        "PCA takes many measurements and summarizes the biggest directions of variation so a large table can be viewed as a simpler map. The biggest variation is not always the biological answer."
      ],
      [
        "Find sample structure",
        "Samples that behave similarly often appear closer together on the PCA plot. This can reveal groups, outliers, or separation."
      ],
      [
        "Color by metadata",
        "Metadata means labels about samples, such as diagnosis, treatment, collection day, machine, site, or batch. Coloring by metadata helps explain why samples separate."
      ],
      [
        "Catch technical patterns early",
        "A batch effect is a pattern caused by how or when data was collected or processed, not by the biology being studied. If samples separate mostly by technical labels, investigate before claiming biology."
      ]
    ],
    "bullets": [
      "PCA is often one of the first QC plots in an omics workflow because it can reveal big biological, technical, or quality patterns.",
      "Outliers can reflect technical problems or unusual biology.",
      "Metadata helps turn PCA from a picture into an explanation."
    ],
    "questions": [
      {
        "prompt": "PCA separates samples by sequencing day. What should you suspect?",
        "choices": [
          "Batch effect",
          "New subtype",
          "No pattern"
        ],
        "answerSalt": "66fc6fd1e4c75d2e107dbdd702b4782f",
        "answerHash": "6c06233b4f22b96a2a68bf1bd29198d502f4c4daaeeca83624dd81e710074f8f",
        "hint": "A sequencing-day pattern may be technical rather than biological."
      },
      {
        "prompt": "Why color PCA by metadata?",
        "choices": [
          "Decorate the plot",
          "Create more PCs",
          "Explain patterns"
        ],
        "answerSalt": "1310b1de0c96bdbc312a8e4ccfc6de03",
        "answerHash": "5af04ffe0a500298df6702796f7932feb30248dd138524e5aaf6319f40836ecc",
        "hint": "Metadata can reveal whether PCA patterns match biology or technical factors."
      },
      {
        "prompt": "What does PCA summarize?",
        "choices": [
          "Only significant genes",
          "Major variation",
          "Only cluster labels"
        ],
        "answerSalt": "a85c6336395b48ab5ad734b61306d7e5",
        "answerHash": "f01849e5423c9be66ddaeb19f4836b06f3313b15eb97075504b1a908d8a911da",
        "hint": "PCA summarizes big directions of variation in the data."
      }
    ]
  },
  "mira_final": {
    "concept": "volcano",
    "teacher": "Captain Mira Tidewell",
    "portrait": "assets/portraits/teachers/mira.png",
    "title": "Lesson 10: Volcano Plots",
    "short": "A volcano plot is a graph for comparing two biological groups, such as treated vs untreated samples, and finding genes that changed meaningfully with statistical support.",
    "concepts": [
      "Volcano plot",
      "Fold-change",
      "log2 fold-change",
      "p-values",
      "FDR"
    ],
    "scaffold": [
      [
        "Compare two groups",
        "A volcano plot helps us compare two biological groups, such as treated vs untreated samples, and find genes that changed meaningfully and have enough statistical support to follow up."
      ],
      [
        "Each dot is one gene",
        "Each dot usually represents one gene. The left/right direction shows whether the gene went down or up, and the height shows statistical support."
      ],
      [
        "Measure fold-change",
        "Fold-change is a ratio. For example, if Group A is 10 and Group B is 40, then 40 divided by 10 = 4-fold higher."
      ],
      [
        "Translate with log2",
        "Log2 is a way to count doublings. No change becomes 0, doubling becomes +1, and cutting in half becomes -1, which makes increases and decreases easier to compare."
      ],
      [
        "Measure statistical evidence",
        "A p-value asks how surprising the observed difference would be if there were no real change."
      ],
      [
        "Correct for many tests",
        "FDR means false discovery rate. It helps when you test thousands of genes, so random chance hits do not dominate the list."
      ],
      [
        "Read the whole volcano",
        "The strongest follow-up candidates are usually far from the center and high on the plot: meaningful change plus strong statistical support."
      ]
    ],
    "bullets": [
      "A volcano plot is a graph, not proof by itself; check thresholds, FDR, biology, and data quality.",
      "Left/right tells you the direction and size of change.",
      "Higher points have stronger statistical support, and FDR protects long gene lists from too many false discoveries."
    ],
    "questions": [
      {
        "prompt": "In a volcano plot, one dot usually represents...",
        "choices": [
          "One patient",
          "One gene",
          "One color key"
        ],
        "answerSalt": "8fcc33f9baba2aaefef97ca13340ebe2",
        "answerHash": "6d292efeb1cbcf748b1b075001281edf914086cb52e8c427b3cc00f871f373c9",
        "hint": "Volcano plots usually place one gene per dot."
      },
      {
        "prompt": "The x-axis usually shows...",
        "choices": [
          "Cluster number",
          "Sample count",
          "log2 fold-change"
        ],
        "answerSalt": "167b655cedaf247cab5f3e1ab8f5b819",
        "answerHash": "34858a6b48b847a44df076d62a6dc92104a2fb795a7802c49d4a52a1f3e98b12",
        "hint": "The x-axis shows direction and size of change."
      },
      {
        "prompt": "Why use FDR in genomics?",
        "choices": [
          "Control many tests",
          "Rotate axes",
          "Count rows"
        ],
        "answerSalt": "d9bbdd2a2183e94b7c97b46438b7b914",
        "answerHash": "3d7527bc29030c0248c92788b551f31050947e65771010c66ad19d1d51f69eac",
        "hint": "FDR helps control false discoveries when many genes are tested."
      },
      {
        "prompt": "Which volcano points are strongest candidates?",
        "choices": [
          "Center and low",
          "Far from center and high",
          "Lowest only"
        ],
        "answerSalt": "e5f572b4f00b2fc4161eebf728abd4e6",
        "answerHash": "a0ca023692b540b1bd47f02dbc009e0dee69eb1207cff7b6a2b3a31b09d28209",
        "hint": "Strong candidates have large change and strong statistical evidence."
      }
    ]
  },
  "sultan_finale": {
    "concept": "summary",
    "teacher": "Sultan Rafiq",
    "title": "Lesson 11: Final Evidence Story",
    "short": "The hardest step is combining center, spread, scale, visual patterns, statistical support, metadata, and biology into a careful final interpretation.",
    "concepts": [
      "Integration",
      "Center",
      "Spread",
      "Normalization",
      "Heatmaps",
      "UMAP",
      "PCA",
      "Volcano",
      "FDR"
    ],
    "sceneImg": "assets/story1/sultan_audience.png",
    "portrait": "assets/portraits/teachers/sultan_modal.png",
    "scaffold": [
      [
        "Start with the question",
        "Choose the plot that best matches the question you are trying to answer. The question tells you what kind of evidence you need."
      ],
      [
        "Check for technical traps",
        "Metadata means labels about how data was collected, such as day, site, machine, reagent lot, or processing batch. If a pattern follows metadata like these, think about batch effects."
      ],
      [
        "Compare visual evidence",
        "Use heatmaps for broad patterns, UMAP for neighborhoods, PCA for QC, and volcano plots for differential-expression candidates. QC means quality control: checking for problems before deeper interpretation."
      ],
      [
        "Judge statistical support",
        "Use fold-change, p-values, and FDR to decide which results deserve attention. Fold-change shows size, p-value shows statistical evidence, and FDR protects against false discoveries when many genes are tested."
      ],
      [
        "Build the final interpretation",
        "The best answer is supported by visuals, metadata, statistics, and biological reasoning together. One plot gives a clue; multiple checks give confidence."
      ]
    ],
    "bullets": [
      "The final skill is integration, not memorizing one plot at a time.",
      "A beautiful plot can still be misleading if metadata says the pattern is technical.",
      "A strong conclusion survives multiple checks: visuals, metadata, statistics, and biology."
    ],
    "questions": [
      {
        "prompt": "With one huge outlier, which center is often more robust?",
        "choices": [
          "Mean",
          "Median",
          "Maximum"
        ],
        "answerSalt": "972f2e3c7a107d6773df7dbb9769b5d8",
        "answerHash": "f084255f0b7909918cb8b462db39c3dab16bc82f02b8f24ee25cc457aee6abc2",
        "hint": "The median is less affected by one extreme value."
      },
      {
        "prompt": "Two sets average 100, but one is wider. What describes that?",
        "choices": [
          "Standard deviation",
          "Mode only",
          "Column name"
        ],
        "answerSalt": "12cbda11de6ffd8e2d5f931380b415dd",
        "answerHash": "72b6288a7c07983590857b38eec73157081aa54c1f5cbdf5e23a629582509581",
        "hint": "Standard deviation describes spread around the mean."
      },
      {
        "prompt": "Before comparing age and cholesterol together, consider...",
        "choices": [
          "Changing colors",
          "Ignoring units",
          "Normalizing values"
        ],
        "answerSalt": "2b8458f4c00229ebe28e23edfa066e46",
        "answerHash": "83c49acb261a600966081bef3cfb643267072303aabbd5c51f0541a268cb0e6d",
        "hint": "Different units and ranges often need normalization or scaling."
      },
      {
        "prompt": "A strong correlation cell means variables...",
        "choices": [
          "Move together",
          "Prove causation",
          "Become genes"
        ],
        "answerSalt": "536124105f295540f3eb9259adbdd30e",
        "answerHash": "3efabb84e8a9f4a8fe587c60558d814fef39e8e9a5dc27fa64939b365377c8cd",
        "hint": "Correlation means association, not automatic cause."
      },
      {
        "prompt": "A gene-heatmap block should be checked with...",
        "choices": [
          "Color alone",
          "Normalization and metadata",
          "No labels"
        ],
        "answerSalt": "96058ff4b4e5c39477eff6106bbdfb02",
        "answerHash": "a6ec7066c35459f908b186cb64d66e44d3736cd80f605e20fb6e2aa373417b00",
        "hint": "Heatmaps need color keys, normalization, labels, and metadata."
      },
      {
        "prompt": "If PCA separates by sequencing day, next check...",
        "choices": [
          "New disease subtype",
          "Ignore the plot",
          "Batch effects"
        ],
        "answerSalt": "5c6f9944b3c21f855bf89b724f45eeb9",
        "answerHash": "7e6030687ab4ff8da6000b6cf8f4ddca4a055666c9c5b7bf23df86d50e9ea646",
        "hint": "Sequencing day can indicate a batch effect."
      },
      {
        "prompt": "Which final claim is strongest?",
        "choices": [
          "Single pretty plot",
          "Longest label",
          "Multiple checks agree"
        ],
        "answerSalt": "56a7ec33a60c0b00ee274bac30a8d54c",
        "answerHash": "a1ca3fca5eafbbe36a3c6bae09c19860fddf5cbb1a7ceee6aacae6e491fc70e5",
        "hint": "The strongest story is supported by multiple checks."
      }
    ]
  }
};
