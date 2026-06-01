# Fruit Classification - AI Fruit Ripeness Detection

AI-powered system that detects fruit type and classifies ripeness.

## Features

- Detects: Apple, Banana, Orange
- Classifies: Overripe, Ripe, Unripe
- Accuracy: 100% classification, 99.4% detection

## Models

- Classification: EfficientNetB0
- Detection: YOLOv11n

## Quick Start

```bash
pip install -r requirements.txt
uvicorn src.main:app --host 0.0.0.0 --port 8000
```

## Deployment

- Backend: Railway/Render
- Frontend: Vercel

## Dataset

- Fruit Ripeness (Kaggle)
- LVIS Fruits & Vegetables (Kaggle)