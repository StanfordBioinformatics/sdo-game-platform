/* OMICS_I18N_DISPLAY_V1 */
(() => {
  'use strict';

  const PATCH_VERSION = '1.21-story1-keith';
  // Keep the v1.17 class names so the existing CSS continues to style the buttons.
  const BUTTON_CLASS = 'miniAnswerBtnV117';
  const BOX_CLASS = 'miniAnswerBoxV117';
  const ROW_CLASS = 'miniCheckStandaloneV117';

  const ANSWER_RULES = [
    [/before choosing a graph|before choosing a picture|before picking a picture/i, 'Ask, “What question am I trying to answer with this data?” For example, ask whether you want to compare groups, find a pattern, or spot something unusual before choosing a graph.'],
    [/read on a graph before interpreting|x-axis.*y-axis.*units|axes and units/i, 'Read the x-axis, y-axis, and units first. The axes tell what is being measured, and the units tell whether the numbers are days, beats per minute, mg/dL, or something else.'],
    [/which graph job.*compare|picture job.*compare|graph job would help/i, 'Use a comparison graph when you want to compare two groups. The graph’s job should match the question you are asking.'],
    [/interesting graph pattern|interesting pattern/i, 'Check the labels, axes, units, and context before making a claim. A graph is a clue, not the full answer by itself.'],
    [/square root after averaging squared deviations|take the square root after/i, 'We take the square root to change the spread back into a normal distance scale. For example, if the averaged squared distance is 4, then √4 = 2, so the answer is 2 units instead of squared units.'],
    [/marker gene/i, 'A marker gene is a gene that is usually high in a known cell type. If a cluster has marker genes for T cells, that evidence can help label the cluster as T cells.'],
    [/UMAP-1|UMAP 1/i, 'UMAP-1 is a layout coordinate that helps place dots on the screen. It is not a direct biology measurement like age, cholesterol, or expression of one gene.'],
    [/technical label/i, 'A technical label describes how the data was made, such as machine, collection day, sequencing run, site, or batch. If PCA separates by a technical label, it may be a batch effect instead of biology.'],
    [/statistical evidence mean|statistical evidence/i, 'Statistical evidence is a clue about whether a difference is probably real or could just be random wiggle. In a volcano plot, taller points usually have stronger support, often from smaller p-values or adjusted p-values.'],
    [/FDR help.*thousands|false discovery rate|thousands of genes/i, 'FDR means false discovery rate. It helps control false discoveries when thousands of genes are tested, so the follow-up list is not filled with random chance hits.'],
    [/before choosing a picture|before picking a picture/i, 'Ask, “What question am I trying to answer with this data?” For example, ask whether you want to compare groups, find a pattern, or spot something unusual before choosing a picture.'],
    [/balanced.*mean.*median|mean and median.*balanced/i, 'When data is balanced, the mean and median should be close together because no extreme value is pulling the average far away from the middle.'],
    [/z-score|z score/i, 'A z-score tells how far a value is from the mean using standard deviation as the ruler. A z-score of +2 means the value is two standard deviations above the mean.'],
    [/40, 55, and 70|after min-max normalization/i, 'Using min = 40 and range = 30, 40 becomes 0.00, 55 becomes 0.50, and 70 becomes 1.00. This shows each value’s position on the 0-to-1 scale.'],
    [/raw values.*normalized values.*relationship scores|inside a correlation matrix.*relationship scores|numbers inside a correlation matrix/i, 'The numbers inside a correlation matrix are relationship scores from -1 to +1. They are not raw Age, HR, or Chol values, and they are not min-max normalized values.'],
    [/center measure describe|what does a center/i, 'A center measure describes the usual middle area of a dataset. It gives one helpful summary number, but it does not show every detail.'],
    [/sum to 30|values sum to 30/i, 'The mean is 6 because 30 divided by 5 equals 6. The mean is total divided by the number of values.'],
    [/before finding a median|must you do before finding a median/i, 'Sort the values from low to high first. The median is based on the middle position after the values are ordered.'],
    [/mode in 4, 4, 6, 7, 7, 7|4, 4, 6, 7, 7, 7.*mode/i, 'The mode is 7 because 7 appears three times. 4 appears twice and 6 appears once.'],
    [/wearable baseline.*median|baseline use the median|baseline.*median.*mean/i, 'A wearable baseline might use the median because one unusually high or low reading can pull the mean away from the person’s usual level. The median stays near the middle of the normal readings, so it better represents a typical baseline when there are spikes or outliers.'],
    [/outlier more strongly|feels the outlier/i, 'The mean is affected more by an outlier because it uses every value in the calculation. The median usually changes less because it only depends on the middle value.'],
    [/median usually more robust|why is the median/i, 'The median is usually more robust because it depends on the middle position after sorting. A very large or very small value changes the mean more than the median.'],
    [/sensor spike|possible sensor/i, 'Inspect the strange value and check sensor or sample quality first. An outlier might be an error, but it might also be a real signal.'],
    [/big gap between mean and median/i, 'A big gap between the mean and median suggests the data may be skewed or may contain an outlier. It is a warning to inspect the data more carefully.'],
    [/which dataset looks more spread out/i, 'Dataset B is more spread out because its values are much farther from the mean, even though both datasets have the same mean.'],
    [/standard deviation measure|standard deviation describe/i, 'Standard deviation describes the usual distance of values from the mean. Larger standard deviation means the values are more spread out.'],
    [/deviation mean/i, 'A deviation is how far a value is from the mean. For example, if the mean is 10, then 8 has deviation -2 and 12 has deviation +2.'],
    [/larger SD|larger standard deviation|tight or wide/i, 'Wide data has the larger standard deviation because the values are farther from the mean. Tight data has a smaller standard deviation because the values stay close to the mean.'],
    [/square deviations|squaring/i, 'We square deviations so values below and above the mean do not cancel each other out. The square root then changes the result back into a normal distance, such as beats per minute instead of squared beats.'],
    [/spread useful alongside the mean|patient monitoring/i, 'Spread shows the patient’s usual range of readings. A value far outside the patient’s usual records may be important, even if it does not look extreme by itself.'],
    [/raw 180 and raw 72|fair comparison/i, 'Because they are measured on different scales and units. A cholesterol value of 180 and a heart rate of 72 cannot be compared just by asking which number is bigger.'],
    [/find the range|what is range|range of a set/i, 'Find the smallest and largest values first. The range is largest minus smallest, so it measures the full distance from minimum to maximum.'],
    [/maximum become|minimum become/i, 'After min-max normalization, the minimum becomes 0 and the maximum becomes 1. Other values land between 0 and 1.'],
    [/normalized value of 0\.80|0.80 tell/i, 'A normalized value of 0.80 means the value is near the high end of that feature\'s observed range. It is a position on a 0-to-1 scale, not the original unit.'],
    [/extreme value.*min-max|one extreme value.*scaling|min-max.*tricky/i, 'In min-max scaling, the smallest and largest values set the 0-to-1 ruler. One extreme value can stretch the ruler and squeeze the other values closer together.'],
    [/normalization help|not fix/i, 'Normalization helps put values on a fair shared scale. It does not fix bad labels, missing data, outliers, or batch effects by itself; a batch effect is a pattern caused by how or when data was processed.'],
    [/correlation asks|first question correlation/i, 'Correlation asks whether two variables move together. For example, when one value rises, the other may also tend to rise.'],
    [/diagonal.*correlation|diagonal of a correlation/i, 'The diagonal is strongest because each variable is being compared with itself. A variable matches itself perfectly, so the diagonal correlation is usually 1.00.'],
    [/color of one heatmap cell|one heatmap cell stand/i, 'The color of one cell shows the relationship or measured value for that row-column pair. In a correlation heatmap, it shows how strongly two variables move together.'],
    [/strong cell|spotting a strong cell/i, 'Read the row label and the column label. Those labels tell you which two variables are strongly related.'],
    [/correlation.*causation|prove causation|causal/i, 'A strong correlation means two variables move together, but it does not prove one causes the other. You need context, a mechanism, controls, or an experiment to support causation.'],
    [/rows, columns, and color|rows.*columns.*color/i, 'Rows tell what items are listed down the side, columns tell what items are listed across the top, and color shows the measured value in each cell.'],
    [/columns stand for/i, 'Columns can stand for samples, cells, patients, time points, treatments, or experimental conditions. They tell you where each set of measurements came from.'],
    [/legend.*heatmap|heatmap colors|color key/i, 'Check the legend or color key because it tells what each color means. Also ask whether the colors show raw values, normalized values, or higher/lower values relative to a baseline.'],
    [/color block|strong color block|similar colors/i, 'A block of similar colors may suggest a biological pattern or sample group, but it is only a clue. You still need labels, statistics, and follow-up checks.'],
    [/trust a heatmap block|extra checks/i, 'Check normalization, metadata, batch effects, and follow-up results. These checks help decide whether the block is a real biological pattern or a technical artifact.'],
    [/one dot.*single-cell UMAP|dot usually stand.*UMAP/i, 'One dot usually represents one cell in a single-cell UMAP. Each dot is placed based on how similar that cell is to other cells.'],
    [/dots land close|nearby dots.*UMAP/i, 'Nearby dots usually mean the cells or samples have similar profiles. Nearby dots are more similar than dots that are far apart.'],
    [/label a cluster|cluster label/i, 'Marker genes, metadata, known biology, and experimental labels can help name a cluster. A visible cluster is a clue; color or shape alone is not enough evidence.'],
    [/UMAP axes|interpret the UMAP axes/i, 'Treat the axes as layout coordinates, not direct biological measurements. Focus on neighborhoods, clusters, and supporting metadata instead of exact axis values.'],
    [/PCA solving|compress/i, 'PCA helps with viewing many measurements at once. It compresses a large table into a few summary axes so the biggest patterns of variation are easier to inspect.'],
    [/patterns can PCA|PCA help you notice/i, 'PCA can help reveal groups, outliers, sample separation, and possible batch effects before deeper analysis. The biggest pattern is not automatically the biological answer.'],
    [/metadata make a PCA|color a PCA/i, 'Metadata helps explain why samples separate. It can show whether the pattern matches biology, treatment, diagnosis, collection day, machine, or batch.'],
    [/collection day|sequencing day/i, 'Check for a batch effect before making a biological conclusion. Collection day may explain the pattern better than disease or treatment.'],
    [/volcano plot used to compare|what is a volcano plot/i, 'A volcano plot compares two biological groups, such as treated vs untreated samples. It is a graph that helps find genes with large change and statistical support.'],
    [/one dot.*volcano|dot usually represent.*volcano/i, 'One dot usually represents one gene. Its left-right position shows change size and direction, and its height shows statistical support.'],
    [/fold-change tell|fold change tell/i, 'Fold-change tells how many times higher or lower one group is compared with another group. For example, 40 compared with 10 is a 4-fold increase.'],
    [/log2 fold-change|log2.*compare|doubling/i, 'Log2 fold-change makes increases and decreases easier to compare. No change becomes 0, doubling becomes +1, and cutting in half becomes -1.'],
    [/p-value answer|p value answer/i, 'The p-value asks: if there were no real difference, how surprising would this observed result be? A smaller p-value means the result would be less likely under no real change.'],
    [/-log10|tiny p-values/i, 'The -log10 transformation turns very small p-values into taller points, so stronger statistical support becomes easier to see on the plot.'],
    [/FDR.*genomics|why is FDR/i, 'Genomics often tests thousands of genes at once. FDR helps control false discoveries so the significant gene list is not filled with random chance hits.'],
    [/interesting.*volcano|strongest candidates|far from center/i, 'The strongest volcano candidates are usually far from the center and high on the plot. That means they combine meaningful change size with strong statistical support, but they still need follow-up checks.'],
    [/question come before|before the figure|before choosing a picture|before picking/i, 'The question should come first because it tells you which plot is useful. PCA is good for QC, UMAP for neighborhoods, heatmaps for patterns, and volcano plots for differential-expression candidates.'],
    [/metadata can reveal a batch|what metadata/i, 'Metadata such as collection day, sequencing run, machine, site, reagent lot, operator, or processing batch can reveal a batch effect.'],
    [/quality-control question|QC question/i, 'I would usually start with PCA because it quickly shows sample structure, outliers, and possible batch effects before deeper interpretation.'],
    [/three ingredients|statistical strength/i, 'Fold-change, p-value, and FDR. Fold-change shows how large the change is, p-value shows statistical support, and FDR controls false discoveries across many tests.'],
    [/four kinds of support|final interpretation/i, 'A strong final interpretation is supported by visuals, metadata, statistics, and biology. The best conclusion is one that survives all four checks.']
  ];

  function esc(s) {
    return String(s ?? '').replace(/[&<>'"]/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[ch]));
  }

  function cleanQuestion(quiz) {
    const clone = quiz.cloneNode(true);
    clone.querySelectorAll('button,.miniAnswerBox,.miniAnswerBoxV115,.miniAnswerBoxV116,.miniAnswerBoxV117,.miniAnswerBoxV118,.miniAnswerBtn,.miniAnswerBtnV115,.miniAnswerBtnV116,.miniAnswerBtnV117,.miniAnswerBtnV118').forEach(n => n.remove());
    let text = (window.OMICS_I18N.sourceText(clone) || '').replace(/\s+/g, ' ').trim();
    text = text.replace(/^Mini-check:\s*/i, '').trim();
    return text || 'In one sentence, how would you explain this step?';
  }

  function isGenericFallbackAnswer(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    return !t
      || /^A good answer names the idea in the question/i.test(t)
      || /^Use the step idea/i.test(t)
      || /^Mean, median, and mode are three useful ways/i.test(t)
      || /^The mode is the value that appears most often\.?$/i.test(t)
      || /^A volcano plot highlights changes that are both large and statistically supported\.?$/i.test(t);
  }

  function cleanExistingAnswer(quiz) {
    const box = quiz && quiz.querySelector('.miniAnswerBox,.miniAnswerBoxV115,.miniAnswerBoxV116,.miniAnswerBoxV117,.miniAnswerBoxV118');
    if (!box) return '';
    let text = (window.OMICS_I18N.sourceText(box) || '').replace(/\s+/g, ' ').trim();
    text = text.replace(/^Suggested answer:\s*/i, '').trim();
    return isGenericFallbackAnswer(text) ? '' : text;
  }

  function answerFor(question, existingAnswer = '') {
    const q = String(question || '');
    for (const [regex, answer] of ANSWER_RULES) {
      if (regex.test(q)) return answer;
    }
    if (existingAnswer && !isGenericFallbackAnswer(existingAnswer)) return existingAnswer;
    return 'Use the step idea and give one short reason in your own words.';
  }

  function rewriteMiniCheck(quiz, index) {
    if (!quiz) return;
    const question = cleanQuestion(quiz);
    const existingAnswer = cleanExistingAnswer(quiz);
    const existingQuestion = quiz.dataset.miniQuestionText || '';
    const wasOpen = quiz.dataset.answerOpen === 'true';

    if (quiz.dataset.miniAnswerStandalone === PATCH_VERSION && existingQuestion === question && quiz.querySelector(`.${BUTTON_CLASS}`)) return;

    const id = `miniAnswerV118_${index}_${Math.random().toString(36).slice(2)}`;
    quiz.dataset.miniAnswerStandalone = PATCH_VERSION;
    quiz.dataset.miniQuestionText = question;
    quiz.dataset.answerOpen = wasOpen ? 'true' : 'false';
    quiz.classList.remove('miniCheckStandaloneV116');
    quiz.classList.add(ROW_CLASS);
    quiz.innerHTML = window.OMICS_I18N.html(`
      <div class="miniCheckStandaloneMainV117">
        <span class="miniCheckStandaloneLabelV117">Mini-check:</span>
        <span class="miniCheckStandaloneQuestionV117">${esc(question)}</span>
      </div>
      <button class="${BUTTON_CLASS}" type="button" data-answer-id="${id}" aria-controls="${id}" aria-expanded="${wasOpen ? 'true' : 'false'}">${wasOpen ? 'Hide answer' : 'Show answer'}</button>
      <div id="${id}" class="${BOX_CLASS}" ${wasOpen ? '' : 'hidden style="display:none"'}><b>Suggested answer:</b> ${esc(answerFor(question, existingAnswer))}</div>
    `);
  }

  function scan() {
    document.querySelectorAll('.slideMiniQuiz').forEach((quiz, i) => rewriteMiniCheck(quiz, i));
  }

  function setBox(btn, show) {
    const id = btn && btn.getAttribute('data-answer-id');
    const box = id ? document.getElementById(id) : null;
    const quiz = btn && btn.closest && btn.closest('.slideMiniQuiz');
    if (!box) return;
    if (show) {
      box.hidden = false;
      box.removeAttribute('hidden');
      box.style.display = 'block';
      window.OMICS_I18N.setText(btn,'Hide answer');
      btn.setAttribute('aria-expanded', 'true');
      if (quiz) quiz.dataset.answerOpen = 'true';
    } else {
      box.hidden = true;
      box.setAttribute('hidden', '');
      box.style.display = 'none';
      window.OMICS_I18N.setText(btn,'Show answer');
      btn.setAttribute('aria-expanded', 'false');
      if (quiz) quiz.dataset.answerOpen = 'false';
    }
  }

  function toggle(btn) {
    const id = btn && btn.getAttribute('data-answer-id');
    const box = id ? document.getElementById(id) : null;
    if (!box) return;
    const shouldShow = box.hidden || box.hasAttribute('hidden') || box.style.display === 'none';
    setBox(btn, shouldShow);
  }

  document.addEventListener('pointerdown', ev => {
    const btn = ev.target && ev.target.closest && ev.target.closest(`.${BUTTON_CLASS}`);
    if (!btn) return;
    ev.stopPropagation();
  }, true);

  document.addEventListener('click', ev => {
    const btn = ev.target && ev.target.closest && ev.target.closest(`.${BUTTON_CLASS}`);
    if (!btn) return;
    ev.preventDefault();
    ev.stopPropagation();
    toggle(btn);
  }, true);

  function enforceLoginSilence() {
    const audio = document.getElementById('bgMusic');
    if (!audio) return;
    if (document.body.classList.contains('authLocked')) {
      try { audio.pause(); } catch (e) {}
      audio.muted = true;
    } else if (audio.muted) {
      audio.muted = false;
    }
  }

  document.addEventListener('click', ev => {
    const musicControl = ev.target && ev.target.closest && ev.target.closest('#musicControls');
    if (!musicControl) return;
    if (document.body.classList.contains('authLocked')) {
      ev.preventDefault();
      ev.stopPropagation();
      enforceLoginSilence();
    }
  }, true);

  window.addEventListener('omics-auth-login', () => {
    const audio = document.getElementById('bgMusic');
    if (audio) audio.muted = false;
  });

  window.forceMiniCheckAnswersV117 = scan;
  window.forceMiniCheckAnswersV118 = scan;
  window.toggleMiniAnswerV117 = toggle;
  window.toggleMiniAnswerV118 = toggle;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { scan(); enforceLoginSilence(); });
  } else {
    scan(); enforceLoginSilence();
  }

  new MutationObserver(() => { scan(); enforceLoginSilence(); })
    .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

  setInterval(() => { scan(); enforceLoginSilence(); }, 750);
})();
