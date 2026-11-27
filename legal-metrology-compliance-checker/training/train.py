import os
import shutil
from ultralytics import YOLO

def main():
    print("Initializing YOLOv8 model training...")
    
    # Load base YOLOv8 nano model
    model = YOLO("yolov8n.pt")
    
    # Train on dataset/dataset.yaml
    results = model.train(
        data="dataset/dataset.yaml",
        epochs=15,
        imgsz=640,
        batch=8,
        project="runs",
        name="detect_metrology",
        exist_ok=True,
    )
    
    # Copy best weights to backend/weights/best.pt and best_yolov8_metrology.pt
    os.makedirs("backend/weights", exist_ok=True)
    trained_weights_path = os.path.join("runs", "detect_metrology", "weights", "best.pt")
    
    if os.path.exists(trained_weights_path):
        shutil.copy(trained_weights_path, "backend/weights/best.pt")
        shutil.copy(trained_weights_path, "backend/weights/best_yolov8_metrology.pt")
        print("Trained model weights successfully saved to backend/weights/best.pt")
    else:
        print("Warning: Could not find trained weights at", trained_weights_path)

if __name__ == "__main__":
    main()
