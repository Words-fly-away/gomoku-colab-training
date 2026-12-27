# Gomoku Hybrid-PUCT Colab Package

This package runs the current 15x15 freestyle Gomoku self-play trainer in Google Colab. It combines threat-space hard constraints, a policy prior from local shape scoring, lightweight PUCT rollouts, and self-play weight updates.

## Colab use

1. Upload `gomoku-colab-bundle.zip` to Colab, or upload `gomoku_colab_training.ipynb` and the zip separately.
2. Run the notebook cells in order.
3. Set `BATCHES` and `ROUNDS_PER_BATCH`. Each batch writes a JSON result, a deep review, and `training_state.json`.
4. Set `USE_DRIVE = True` to persist checkpoints to Google Drive.

The trainer is checkpointed between batches. Colab free sessions can be reclaimed, so an infinite uninterrupted run cannot be guaranteed; rerunning the notebook resumes from the saved state.
