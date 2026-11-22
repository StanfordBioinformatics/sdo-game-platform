/* Original Story 1 content; local-edition projection. */
window.STORY4_MINIGAMES = {
  "lina_central_tendency": {
    "type": "sequence",
    "title": "Build the Center Toolkit",
    "prompt": "Put the center-finding steps in the right order.",
    "teacherTip": "First collect values, then choose the best center for the question.",
    "order": [
      "Collect values",
      "Sort values",
      "Find mean",
      "Find median",
      "Find mode"
    ],
    "orderGroups": [
      [
        "Collect values"
      ],
      [
        "Sort values"
      ],
      [
        "Find mean",
        "Find median",
        "Find mode"
      ]
    ],
    "cards": [
      {
        "icon": "🧾",
        "label": "Collect values",
        "note": "Gather the measurements."
      },
      {
        "icon": "📏",
        "label": "Sort values",
        "note": "Order them from low to high."
      },
      {
        "icon": "➗",
        "label": "Find mean",
        "note": "Average the values."
      },
      {
        "icon": "🎯",
        "label": "Find median",
        "note": "Pick the middle."
      },
      {
        "icon": "🔁",
        "label": "Find mode",
        "note": "Find the repeat winner."
      }
    ],
    "win": "Center toolkit ready: mean, median, and mode each answer a different version of “typical.”"
  },
  "omar_outliers": {
    "type": "selectSafe",
    "title": "Outlier Detective Board",
    "prompt": "Pick the best actions after one strange value appears.",
    "teacherTip": "An outlier can be an error, a rare patient, or a real signal. Investigate before deciding.",
    "cards": [
      {
        "icon": "🔍",
        "label": "Inspect the strange value",
        "good": true,
        "note": "Outliers deserve review."
      },
      {
        "icon": "📊",
        "label": "Compare mean and median",
        "good": true,
        "note": "A large gap suggests skew."
      },
      {
        "icon": "🧪",
        "label": "Check sensor or sample quality",
        "good": true,
        "note": "It might be a technical problem."
      },
      {
        "icon": "🗑️",
        "label": "Delete it without checking",
        "good": false,
        "note": "You may erase a real signal."
      },
      {
        "icon": "⚖️",
        "label": "Use median when appropriate",
        "good": true,
        "note": "Median can be more robust."
      }
    ],
    "win": "Outlier case solved: investigate first, then choose the right summary."
  },
  "idris_standard_deviation": {
    "type": "selectSafe",
    "title": "Spread Signal Check",
    "prompt": "Pick the statements that correctly describe standard deviation.",
    "teacherTip": "Standard deviation is about spread around the mean, not about the center alone.",
    "cards": [
      {
        "icon": "📏",
        "label": "Large spread means larger SD",
        "good": true,
        "note": "More distance from the mean."
      },
      {
        "icon": "🎯",
        "label": "Tight values mean smaller SD",
        "good": true,
        "note": "Values stay near the center."
      },
      {
        "icon": "⚖️",
        "label": "Same mean can still have different SD",
        "good": true,
        "note": "Center and spread differ."
      },
      {
        "icon": "🔁",
        "label": "Mode and SD are the same thing",
        "good": false,
        "note": "Mode is frequency, SD is spread."
      },
      {
        "icon": "🧬",
        "label": "Spread can matter in patient baselines",
        "good": true,
        "note": "Variability can be clinically important."
      }
    ],
    "win": "Spread signal locked: standard deviation tells how far values usually sit from the mean."
  },
  "safiya_normalization": {
    "type": "sequence",
    "title": "Fair Scale Converter",
    "prompt": "Build the min-max normalization recipe.",
    "teacherTip": "Min becomes 0, max becomes 1, and every other value becomes a position in between.",
    "order": [
      "Find minimum",
      "Find maximum",
      "Subtract minimum",
      "Divide by range",
      "Compare fairly"
    ],
    "cards": [
      {
        "icon": "⬇️",
        "label": "Find minimum",
        "note": "Smallest value."
      },
      {
        "icon": "⬆️",
        "label": "Find maximum",
        "note": "Largest value."
      },
      {
        "icon": "➖",
        "label": "Subtract minimum",
        "note": "X minus min."
      },
      {
        "icon": "➗",
        "label": "Divide by range",
        "note": "Max minus min."
      },
      {
        "icon": "📐",
        "label": "Compare fairly",
        "note": "Use the shared 0 to 1 ruler."
      }
    ],
    "win": "Fair scale built: raw values are now easier to compare across features."
  },
  "nuri_correlation_heatmap": {
    "type": "selectSafe",
    "title": "Relationship Map Reader",
    "prompt": "Pick the correct ways to read a correlation heatmap.",
    "teacherTip": "Correlation shows association, not automatic cause.",
    "cards": [
      {
        "icon": "🔗",
        "label": "Look for strong pair relationships",
        "good": true,
        "note": "Darker cells can show stronger links."
      },
      {
        "icon": "↘️",
        "label": "Expect the diagonal to be strong",
        "good": true,
        "note": "A variable matches itself."
      },
      {
        "icon": "⚠️",
        "label": "Remember correlation is not causation",
        "good": true,
        "note": "Association needs follow-up."
      },
      {
        "icon": "🏁",
        "label": "Claim causation from one dark cell",
        "good": false,
        "note": "That is too strong."
      },
      {
        "icon": "🧪",
        "label": "Use biology and metadata to explain it",
        "good": true,
        "note": "Context matters."
      }
    ],
    "win": "Relationship map solved: strong correlation is a clue that needs context."
  },
  "nuri_gene_heatmap": {
    "type": "matchBins",
    "title": "Heatmap Axis Sort",
    "prompt": "Sort each heatmap part into the correct meaning.",
    "teacherTip": "Read the axes and legend before interpreting the color pattern.",
    "bins": [
      "Rows",
      "Columns",
      "Color",
      "Context"
    ],
    "cards": [
      {
        "icon": "🧬",
        "label": "Genes",
        "bin": "Rows"
      },
      {
        "icon": "🧪",
        "label": "Samples or conditions",
        "bin": "Columns"
      },
      {
        "icon": "🟩",
        "label": "Up-regulated / down-regulated signal",
        "bin": "Color"
      },
      {
        "icon": "🏷️",
        "label": "Treatment, disease, batch, or metadata",
        "bin": "Context"
      }
    ],
    "win": "Heatmap map solved: rows, columns, color, and context now tell one evidence story."
  }
};
