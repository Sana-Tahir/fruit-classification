FROM python:3.10-slim

WORKDIR /app

# Install dependencies
RUN pip install --no-cache-dir torch torchvision ultralytics fastapi uvicorn python-multipart Pillow numpy requests

COPY src/ ./src/

# Download model files from GitHub Releases
RUN mkdir -p models/classification models/detection/fruit_detector_core3/weights &&     curl -L -o models/classification/best_efficientnet.pth       https://github.com/Sana-Tahir/fruit-classification/releases/download/v1.0/best_efficientnet.pth &&     curl -L -o models/detection/fruit_detector_core3/weights/best.pt       https://github.com/Sana-Tahir/fruit-classification/releases/download/v1.0/best.pt

EXPOSE 8000

CMD ["uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000"]
