
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageDraw, ImageFont
import torch
import torch.nn as nn
from torchvision import models, transforms
from ultralytics import YOLO
import numpy as np
import io
import base64
import json
from pathlib import Path

# ── Initialize App ─────────────────────────────────────────
app = FastAPI(title="FruitVision API", version="1.0")

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Load Models (once at startup) ──────────────────────────
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# Classification model
classifier = models.efficientnet_b0(weights=None)
in_features = classifier.classifier[1].in_features
classifier.classifier[1] = nn.Linear(in_features, 3)
classifier.load_state_dict(torch.load("models/classification/best_efficientnet.pth"))
classifier = classifier.to(DEVICE).eval()

# Detection model
detector = YOLO("models/detection/fruit_detector_core3/weights/best.pt")

# Transforms
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

CLASSES = ['overripe', 'ripe', 'unripe']
FRUITS = ['apple', 'banana', 'orange']

# ── Endpoints ──────────────────────────────────────────────
@app.get("/health")
async def health():
    return {"status": "healthy", "gpu": str(DEVICE)}

@app.get("/model-info")
async def model_info():
    return {
        "classification": "EfficientNetB0",
        "classification_accuracy": "100%",
        "detection": "YOLOv11n",
        "detection_map50": "99.4%",
        "fruits_supported": FRUITS,
        "ripeness_classes": CLASSES
    }

@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    # Read image
    contents = await file.read()
    image = Image.open(io.BytesIO(contents)).convert('RGB')
    
    # YOLO detection
    results = detector(image, conf=0.4, verbose=False)
    detections = results[0].boxes
    
    if len(detections) == 0:
        return {
            "success": False,
            "error": "No fruits detected in this image.",
            "suggestion": "Please upload a clear image containing fruits."
        }
    
    # Process detections
    fruit_results = []
    summary = {"overripe": 0, "ripe": 0, "unripe": 0}
    annotated = image.copy()
    draw = ImageDraw.Draw(annotated)
    
    colors = {'overripe': '#FF4444', 'ripe': '#44FF44', 'unripe': '#FFAA00'}
    
    for i, box in enumerate(detections):
        x1, y1, x2, y2 = map(int, box.xyxy[0].cpu().numpy())
        conf = float(box.conf[0].cpu().numpy())
        cls_id = int(box.cls[0].cpu().numpy())
        fruit_name = FRUITS[cls_id]
        
        # Crop and classify
        crop = image.crop((x1, y1, x2, y2))
        tensor = transform(crop).unsqueeze(0).to(DEVICE)
        
        with torch.no_grad():
            output = classifier(tensor)
            pred = output.argmax(1).item()
            confidence = torch.softmax(output, 1)[0, pred].item()
        
        ripeness = CLASSES[pred]
        summary[ripeness] += 1
        
        # Draw box
        color = colors[ripeness]
        draw.rectangle([x1, y1, x2, y2], outline=color, width=4)
        label = f"{fruit_name} | {ripeness} | {confidence:.0%}"
        draw.text((x1, y1-20), label, fill=color)
        
        fruit_results.append({
            "fruit_id": i + 1,
            "fruit_type": fruit_name,
            "ripeness": ripeness,
            "confidence": round(confidence, 4),
            "bbox": [x1, y1, x2, y2]
        })
    
    # Convert to base64
    buffer = io.BytesIO()
    annotated.save(buffer, format="PNG")
    img_base64 = base64.b64encode(buffer.getvalue()).decode()
    
    return {
        "success": True,
        "total_count": len(fruit_results),
        "annotated_image": img_base64,
        "results": fruit_results,
        "summary": summary
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
