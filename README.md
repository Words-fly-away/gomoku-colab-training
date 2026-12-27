# Gomoku Hybrid-PUCT Colab Training

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Words-fly-away/gomoku-colab-training/blob/main/gomoku_colab_training.ipynb)

15×15 freestyle Gomoku Hybrid-PUCT self-play trainer with threat-space constraints, deep per-move review, and checkpoint persistence to Google Drive.

## Quick Start in Google Colab

1. Click the **Open In Colab** badge above (or open [gomoku_colab_training.ipynb](https://colab.research.google.com/github/Words-fly-away/gomoku-colab-training/blob/main/gomoku_colab_training.ipynb)).
2. Click **Runtime → Run all** (代码执行程序 → 全部运行).
3. Authorize Google Drive when prompted (default `USE_DRIVE = True`) so checkpoints (`training_state.json`, batch results, and deep reviews) persist across Colab sessions in `MyDrive/gomoku_checkpoints`.
4. Adjust `BATCHES` and `ROUNDS_PER_BATCH` as needed.

## Included Files

- `gomoku_colab_training.ipynb` — Main Colab notebook (auto-clones this repo, no manual zip upload needed)
- `colab_hybrid_train.js` — Persistent self-play trainer
- `hybrid_engine.js`, `white_agent_engine.js`, `match_engine.js` — Black & white Gomoku engines
- `deep_review_helper.js` — Per-move deep review auditor
- `gomoku-winning-strategy-v4.html` — Interactive strategy visualization & human-vs-AI board
- `hybrid_match_results.json`, `hybrid_deep_review.json` — Initial 20-round baseline records
