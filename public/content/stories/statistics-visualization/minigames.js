/* Original Story 1 content; local-edition projection. */
window.OMICS_MINIGAME_MODULES = {
  "lina_central_tendency": {
    "type": "matchBins",
    "title": "Choose the Center Tool",
    "prompt": "Sort each situation to the center measure that answers it best. This checks whether students can choose mean, median, or mode, not just define them.",
    "teacherTip": "Mean uses every value. Median is the sorted middle and resists one spike. Mode is the most common value or category.",
    "bins": [
      "Mean",
      "Median",
      "Mode"
    ],
    "cards": [
      {
        "icon": "⚖️",
        "label": "Balanced values; every number should help set the average",
        "bin": "Mean"
      },
      {
        "icon": "➗",
        "label": "For 4, 4, 6, 7, 7, 7: total 35 ÷ 6 ≈ 5.83",
        "bin": "Mean"
      },
      {
        "icon": "🛡️",
        "label": "Resting heart rate has one sensor spike; find the usual day",
        "bin": "Median"
      },
      {
        "icon": "🎯",
        "label": "For 4, 4, 6, 7, 7, 7: middle pair is 6 and 7, so median is 6.5",
        "bin": "Median"
      },
      {
        "icon": "🔁",
        "label": "Find the value that appears most often",
        "bin": "Mode"
      },
      {
        "icon": "🏆",
        "label": "For 4, 4, 6, 7, 7, 7: 7 appears three times",
        "bin": "Mode"
      }
    ],
    "win": "Center tool solved: mean is the average, median is the spike-resistant middle, and mode is the most common value."
  },
  "safiya_normalization": {
    "type": "sequence",
    "title": "Fair Scale Converter",
    "prompt": "Build the min-max normalization recipe, including the range step.",
    "teacherTip": "Find the minimum and maximum, calculate the range, then turn each value into a 0-to-1 position.",
    "order": [
      "Find minimum and maximum",
      "Calculate range",
      "Subtract minimum",
      "Divide by range",
      "Compare fairly"
    ],
    "cards": [
      {
        "icon": "⬇️⬆️",
        "label": "Find minimum and maximum",
        "note": "Smallest and largest values."
      },
      {
        "icon": "📏",
        "label": "Calculate range",
        "note": "Maximum minus minimum."
      },
      {
        "icon": "➖",
        "label": "Subtract minimum",
        "note": "X minus min."
      },
      {
        "icon": "➗",
        "label": "Divide by range",
        "note": "Use max minus min."
      },
      {
        "icon": "📐",
        "label": "Compare fairly",
        "note": "Use the shared 0-to-1 ruler."
      }
    ],
    "win": "Fair scale built: minimum, maximum, range, and normalized values are now in order."
  }
};
