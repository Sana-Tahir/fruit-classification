FROM python:3.10-slim

WORKDIR /app

RUN pip install --no-cache-dir torch torchvision ultralytics fastapi uvicorn python-multipart Pillow numpy

COPY src/ ./src/
COPY models/ ./models/

EXPOSE 8000

CMD ["uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000"]
