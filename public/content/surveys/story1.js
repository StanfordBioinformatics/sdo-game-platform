/* Original Story 1 content; local-edition projection. */
window.OMICS_SURVEYS = {
  "statistics-visualization": {
    "storyId": "statistics-visualization",
    "storyTitle": "Story 1 — Statistics & Visualization",
    "pre": {
      "id": "story1-pre-statistics-visualization-v2",
      "phase": "pre",
      "requiredFor": "start",
      "title": "Before Story 1 Survey",
      "eyebrow": "One-time pre-survey",
      "intro": "Before you start Story 1, please take this short survey. It helps us understand your starting point.",
      "submitLabel": "Submit pre-survey",
      "completeTitle": "Pre-survey complete",
      "completeMessage": "Thank you. You can now start Story 1.",
      "continueLabel": "Begin Story 1",
      "sections": [
        {
          "title": "Before you play: your starting point",
          "description": "For rating questions, use 1 = Strongly Disagree and 5 = Strongly Agree.",
          "questions": [
            {
              "id": "prior_statistics_coursework",
              "type": "select",
              "required": true,
              "label": "Before today, how much statistics experience have you had?",
              "options": [
                {
                  "value": "none",
                  "label": "None or almost none"
                },
                {
                  "value": "little",
                  "label": "A little"
                },
                {
                  "value": "some",
                  "label": "Some classroom or self-study experience"
                },
                {
                  "value": "lot",
                  "label": "A lot of experience"
                }
              ]
            },
            {
              "id": "prior_bioinformatics_omics",
              "type": "select",
              "required": true,
              "label": "Before today, how familiar were you with bioinformatics or omics data?",
              "options": [
                {
                  "value": "none",
                  "label": "Not familiar"
                },
                {
                  "value": "heard_terms",
                  "label": "I have heard the terms"
                },
                {
                  "value": "some",
                  "label": "I know some ideas"
                },
                {
                  "value": "experienced",
                  "label": "I have worked with this kind of data"
                }
              ]
            },
            {
              "id": "confidence_mean_median_mode",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can explain the difference between mean, median, and mode."
            },
            {
              "id": "confidence_outliers",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can recognize when an unusual value might change the story in a dataset."
            },
            {
              "id": "confidence_choose_plot",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can choose a plot or calculation that matches the question I want to answer."
            },
            {
              "id": "confidence_heatmap",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can read a heatmap by using the rows, columns, colors, and color key."
            },
            {
              "id": "confidence_pca_umap_volcano",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can give a basic explanation of PCA, UMAP/clustering, or volcano plots."
            },
            {
              "id": "confidence_biomedical_data",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I feel confident learning statistics through biomedical or omics data examples."
            },
            {
              "id": "expect_game_learning",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I think a game can help me learn statistics or bioinformatics."
            },
            {
              "id": "prefer_interactive_learning",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I usually learn better when I can interact with examples instead of only reading or watching."
            }
          ]
        },
        {
          "title": "Open response",
          "questions": [
            {
              "id": "hope_to_learn",
              "type": "textarea",
              "required": false,
              "maxLength": 1000,
              "label": "What do you hope to learn from Story 1?"
            },
            {
              "id": "anything_we_should_know_before",
              "type": "textarea",
              "required": false,
              "maxLength": 1000,
              "label": "Is there anything we should know before you play?"
            }
          ]
        }
      ]
    },
    "post": {
      "id": "story1-post-after-game-survey-v2",
      "phase": "post",
      "requiredFor": "finish",
      "title": "After Game Survey",
      "eyebrow": "One-time post-survey",
      "intro": "Great job finishing Story 1. Please take this short survey to complete the mission and continue to the next step.",
      "submitLabel": "Submit post-survey",
      "completeTitle": "Post-survey complete",
      "completeMessage": "Thank you. Your Story 1 completion can now be recorded.",
      "continueLabel": "Finish Story 1",
      "sections": [
        {
          "title": "Section A. Game Experience",
          "description": "For rating questions, use 1 = Strongly Disagree and 5 = Strongly Agree.",
          "questions": [
            {
              "id": "engaged",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I felt engaged while playing the Story 1 game."
            },
            {
              "id": "productive_challenge",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "The game was challenging in a productive way."
            },
            {
              "id": "understood_tasks",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I understood what I was supposed to do in the game."
            },
            {
              "id": "mechanics_connected",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "The game mechanics were clearly connected to the statistics concepts."
            },
            {
              "id": "feedback_helped",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "The game feedback helped me correct misunderstandings."
            },
            {
              "id": "approachable",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "The game made statistics and bioinformatics feel more approachable."
            },
            {
              "id": "real_biomedical_data",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "The game helped me see how concepts appear in real biomedical data."
            },
            {
              "id": "think_before_plot",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "The game helped me think before choosing a plot, calculation, or interpretation."
            },
            {
              "id": "distracting_from_learning",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "reverseCoded": true,
              "label": "The game was distracting from the actual learning goal."
            }
          ]
        },
        {
          "title": "Section B. Cognitive Load",
          "description": "For rating questions, use 1 = Strongly Disagree and 5 = Strongly Agree.",
          "questions": [
            {
              "id": "mental_effort",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "This activity required a lot of mental effort."
            },
            {
              "id": "overwhelmed",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "reverseCoded": true,
              "label": "I felt overwhelmed during this activity."
            },
            {
              "id": "instructions_easy",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "The instructions were easy to follow."
            },
            {
              "id": "difficulty_appropriate",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "The difficulty level was appropriate for me."
            }
          ]
        },
        {
          "title": "Section C. Learning confidence after playing",
          "description": "These repeat the pre-survey confidence items so we can measure change.",
          "questions": [
            {
              "id": "post_confidence_mean_median_mode",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can explain the difference between mean, median, and mode."
            },
            {
              "id": "post_confidence_outliers",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can recognize when an unusual value might change the story in a dataset."
            },
            {
              "id": "post_confidence_choose_plot",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can choose a plot or calculation that matches the question I want to answer."
            },
            {
              "id": "post_confidence_heatmap",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can read a heatmap by using the rows, columns, colors, and color key."
            },
            {
              "id": "post_confidence_pca_umap_volcano",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I can give a basic explanation of PCA, UMAP/clustering, or volcano plots."
            },
            {
              "id": "post_confidence_biomedical_data",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I feel confident learning statistics through biomedical or omics data examples."
            }
          ]
        },
        {
          "title": "Section D. Open Response",
          "questions": [
            {
              "id": "helped_learning_most",
              "type": "textarea",
              "required": false,
              "maxLength": 1500,
              "label": "What part of the game helped your learning the most?"
            },
            {
              "id": "confusing_part",
              "type": "textarea",
              "required": false,
              "maxLength": 1500,
              "label": "What part of the game was confusing?"
            },
            {
              "id": "one_change",
              "type": "textarea",
              "required": false,
              "maxLength": 1500,
              "label": "What is one thing we should change before more students play?"
            },
            {
              "id": "recommend",
              "type": "likert",
              "required": true,
              "scale": {
                "min": 1,
                "max": 5,
                "left": "Strongly Disagree",
                "right": "Strongly Agree",
                "labels": {
                  "1": "Strongly Disagree",
                  "2": "Disagree",
                  "3": "Neutral",
                  "4": "Agree",
                  "5": "Strongly Agree"
                }
              },
              "label": "I would recommend this game to another student learning these ideas."
            }
          ]
        }
      ]
    }
  }
};
