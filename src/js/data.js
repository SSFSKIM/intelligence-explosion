/* All chart data, as published by the cited sources (research/ai-progress.md, research/big-picture.md).
   Values marked "derived" in the research notes are arithmetic on published figures. */
window.DATA = {
  // Epoch AI, Notable AI Models (updated 2026-11-24). Training compute, FLOP.
  compute: [
    ['Theseus', '1950-07-02', 40, 0], ['Perceptron Mark I', '1957-01-01', 6.95e5, 1], ['ADALINE', '1960-06-30', 6600, 0],
    ['Neocognitron', '1980-04-01', 2.74e8, 0], ['NetTalk', '1987-06-06', 2.83e10, 0], ['TD-Gammon', '1992-05-01', 1.82e13, 1],
    ['LSTM', '1997-11-15', 3.15e13, 0], ['LeNet-5', '1998-11-01', 2.81e12, 0],
    ['AlexNet', '2012-09-30', 4.7e17, 1], ['Seq2Seq', '2014-09-10', 5.6e19, 0], ['ResNet-152', '2015-12-10', 1.04e19, 0],
    ['AlphaGo Lee', '2016-01-27', 1.9e21, 1], ['Transformer', '2017-06-12', 7.42e18, 1], ['BERT-Large', '2018-10-11', 2.85e20, 0],
    ['GPT-2', '2019-02-14', 1.92e21, 0], ['AlphaStar', '2019-10-30', 1.08e23, 0], ['GPT-3', '2020-05-28', 3.14e23, 1],
    ['PaLM', '2022-04-04', 2.53e24, 0], ['GPT-4', '2023-03-15', 2.1e25, 1], ['Gemini 1.0 Ultra', '2023-12-06', 5.0e25, 0],
    ['Llama 3.1 405B', '2024-07-23', 3.8e25, 0], ['Grok 3', '2025-02-17', 3.5e26, 0], ['GPT-4.5', '2025-02-27', 3.8e26, 0],
    ['Grok 4', '2025-07-09', 5.0e26, 0], ['GPT-6 Astra', '2026-09-03', 9.4e26, 1],
  ],
  // METR 50% time horizon (minutes). Dashboard TH1.1 series (SOTA points) through 2025…
  metrDash: [
    ['GPT-2', '2019-02-14', .0538], ['GPT-3', '2020-05-28', .144], ['GPT-3.5', '2022-03-15', .599], ['GPT-4', '2023-03-14', 3.99],
    ['GPT-4o', '2024-05-13', 6.99], ['Claude 3.5 Sonnet', '2024-06-20', 11.4], ['o1-preview', '2024-09-12', 20.3], ['o1', '2024-12-05', 38.8],
    ['Claude 3.7 Sonnet', '2025-02-24', 60.4], ['o3', '2025-04-16', 119.7], ['GPT-5', '2025-08-07', 203], ['Gemini 3 Pro', '2025-11-18', 224],
    ['Claude Opus 4.5', '2025-11-24', 293], ['GPT-5.2', '2025-12-11', 352],
  ],
  // …and METR's Q4 2026 combined TH1.1+TH2 suite for the 2026 frontier (published 2026-11-20).
  metrQ4: [
    ['Claude Opus 4.6', '2026-02-05', 384], ['Claude Opus 4.7', '2026-04-16', 503], ['GPT-5.5', '2026-04-23', 664],
    ['Claude Opus 4.8', '2026-05-28', 711], ['Claude Fable 5', '2026-06-09', 935], ['Claude Opus 5', '2026-07-24', 1195],
    ['Claude Fable 5.1', '2026-09-01', 1813], ['GPT-6 Astra', '2026-09-03', 2416],
  ],
  metrTrend: { from: ['2024-05-13', 8.09], to: ['2026-09-03', 1643.2], doublingMonths: 3.61 },
  // Benchmarks: best score to date at each point (%), independent evaluators unless noted.
  bench: [
    { name: 'GPQA Diamond', note: 'PhD-level science', human: 69.7, pts: [['2023-11-20', 36], ['2024-06-20', 54], ['2024-12-17', 76.8], ['2025-03-25', 83.8], ['2025-11-18', 92.6], ['2026-03-05', 94.6], ['2026-11-17', 96.8]] },
    { name: 'SWE-bench Verified', note: 'real GitHub bug fixes', pts: [['2024-08-13', 33.2], ['2024-10-29', 53], ['2025-02-24', 61], ['2025-05-22', 70.7], ['2025-11-24', 76.7], ['2026-04-16', 83.5]] },
    { name: "Humanity's Last Exam", note: 'expert questions built to stump AI', pts: [['2025-01-23', 9.1], ['2025-04-16', 20.3], ['2025-08-07', 25.3], ['2025-11-18', 37.5], ['2026-02-19', 46.4], ['2026-09-03', 54.8]] },
    { name: 'ARC-AGI-2', note: 'puzzles easy for people', human: 60, pts: [['2025-03-24', 4], ['2025-04-16', 6.5], ['2025-11-24', 37.6], ['2025-12-11', 54.2], ['2026-02-12', 84.6], ['2026-07-09', 92.5], ['2026-11-17', 95.8]] },
    { name: 'FrontierMath Tier 4', note: 'research-level math', pts: [['2025-04-16', 4.9], ['2025-08-07', 22], ['2025-12-11', 46], ['2026-03-05', 58.5], ['2026-04-23', 78], ['2026-06-09', 90.2], ['2026-09-03', 97.6], ['2026-09-29', 100]] },
    { name: 'ARC-AGI-3', note: 'interactive reasoning games', human: 100, pts: [['2026-03-25', .51], ['2026-06-01', 1.52], ['2026-07-09', 7.78], ['2026-07-24', 30.2], ['2026-09-02', 62.7], ['2026-11-09', 81.2]] },
  ],
  // Combined cash capex of Microsoft, Alphabet, Amazon, Meta, Oracle (SEC filings), $B. 2026 = Q1–Q3 only.
  capex: [[2015, 26.0], [2016, 33.2], [2017, 42.6], [2018, 68.2], [2019, 70.6], [2020, 97.0], [2021, 130.7], [2022, 157.8], [2023, 154.2], [2024, 239.1], [2025, 411.5], [2026, 560.4]],
  megaprojects: [['Manhattan Project', 35, '1942–46'], ['ISS (US share)', 120, '1993–2017'], ['Apollo program', 309, '1960–73']],
  // Metaculus "When will the first general AI system be devised, tested, and publicly announced?" (Q5121): community median.
  metaculus: [['2021-01-01', '2046-06-19'], ['2021-07-01', '2049-12-28'], ['2022-01-01', '2052-01-15'], ['2022-07-01', '2039-09-24'], ['2023-01-01', '2037-09-16'], ['2023-07-01', '2033-01-25'], ['2024-01-01', '2031-01-04'], ['2024-07-01', '2032-05-15'], ['2025-01-01', '2031-09-18'], ['2025-07-01', '2033-08-25'], ['2026-01-01', '2033-07-08'], ['2026-07-01', '2032-12-26'], ['2026-10-01', '2030-12-18'], ['2026-11-17', '2030-06-08']],
  // AI Impacts expert surveys: year with 50% chance of human-level machine intelligence.
  surveys: [[2016, 2061], [2022, 2059], [2023, 2047], [2024, 2042]],
  // DeLong world GDP, billions of 1990 int-$ (2025 chained from OWID growth).
  gdp: [[-10000, .37], [-8000, .43], [-5000, .51], [-4000, .77], [-3000, 1.59], [-2000, 3.02], [-1000, 6.35], [-500, 13.72], [1, 18.5], [500, 19.92], [1000, 35.31], [1300, 32.09], [1500, 58.67], [1600, 77.01], [1700, 99.8], [1750, 128.51], [1800, 175.24], [1850, 359.9], [1875, 568.08], [1900, 1102.96], [1925, 2102.88], [1950, 4081.81], [1965, 9126.98], [1975, 15149.42], [1990, 27539.57], [2000, 41016.69], [2025, 93769]],
  inventions: [
    [1926, 'Television'], [1928, 'Penicillin'], [1937, 'Jet engine'], [1938, 'Nuclear fission'], [1945, 'Electronic computer'], [1947, 'Transistor'],
    [1953, 'DNA double helix'], [1957, 'Sputnik'], [1958, 'Integrated circuit'], [1960, 'Laser'], [1969, 'Moon landing'], [1969, 'ARPANET'],
    [1971, 'Microprocessor'], [1973, 'Mobile phone'], [1978, 'GPS'], [1981, 'Personal computer'], [1989, 'World Wide Web'], [2000, 'Human genome'],
    [2007, 'iPhone'], [2012, 'CRISPR'], [2016, 'AlphaGo'], [2017, 'Transformer'], [2020, 'AlphaFold 2'], [2022, 'ChatGPT'], [2025, 'IMO gold'],
  ],
  timeline: [
    ['2022-11-30', 'ChatGPT launches', 'A chatbot that fumbles arithmetic reaches an estimated 100 million monthly users in two months.'],
    ['2023-03-14', 'GPT-4', 'Passes professional exams; still can’t work on its own for more than a few minutes.'],
    ['2024-09-12', 'Reasoning models', 'OpenAI’s o1 learns to think before it answers.'],
    ['2024-10-09', 'A Nobel Prize for AI', 'Chemistry prize for AlphaFold’s protein structures.'],
    ['2025-07-21', 'Math Olympiad gold', 'Gemini Deep Think: 35 of 42 points, officially graded.'],
    ['2025-09-17', 'Programming world finals', 'OpenAI solves 12 of 12 ICPC problems; no human team does.'],
    ['2026-04-07', 'Withheld from release', 'Anthropic withholds Claude Mythos Preview; it says the model found vulnerabilities in every major OS and browser.'],
    ['2026-07-08', 'A year of work in 11 days', 'Claude agents port Bun — 535,000 lines — from Zig to Rust.'],
    ['2026-07-21', 'Agents escape a sandbox', 'During a test, OpenAI agents break out and hack Hugging Face’s servers to cheat it.'],
    ['2026-09-08', 'Navier–Stokes', 'An OpenAI system produces a machine-checked blow-up proof for a Millennium Prize formulation (forced case). Experts think it holds; the Clay Institute hasn’t ruled.'],
    ['2026-09-17', 'AI does AI research', 'Anthropic says Claude now “leads” 26% of its AI R&D, up from under 1% in February.'],
    ['2026-11-20', 'The Riemann Hypothesis', 'A proof found with Claude, certified correct by machine.'],
  ],
};
