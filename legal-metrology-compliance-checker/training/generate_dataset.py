import os
import random
from PIL import Image, ImageDraw

# Create dataset directories
os.makedirs("dataset/images/train", exist_ok=True)
os.makedirs("dataset/images/val", exist_ok=True)
os.makedirs("dataset/labels/train", exist_ok=True)
os.makedirs("dataset/labels/val", exist_ok=True)

# Classes:
# 0 -> net_quantity
# 1 -> mrp
# 2 -> manufacturer
# 3 -> barcode
# 4 -> unit_sale_price
classes = ["net_quantity", "mrp", "manufacturer", "barcode", "unit_sale_price"]

def generate_sample(index: int, split: str = "train"):
    img_w, img_h = 640, 640
    bg_color = (random.randint(230, 255), random.randint(230, 255), random.randint(230, 255))
    img = Image.new("RGB", (img_w, img_h), color=bg_color)
    draw = ImageDraw.Draw(img)
    
    annotations = []

    # 1. Net Quantity Text & Box (Class 0)
    qty_val = f"Net Qty: {random.randint(50, 1000)} g"
    x1, y1 = random.randint(30, 150), random.randint(40, 120)
    w1, h1 = 200, 45
    draw.rectangle([x1, y1, x1 + w1, y1 + h1], outline="navy", width=3)
    draw.text((x1 + 10, y1 + 12), qty_val, fill="black")
    annotations.append((0, x1, y1, w1, h1))

    # 2. MRP Text & Box (Class 1)
    mrp_val = f"MRP Rs. {random.randint(20, 999)}.00 (Incl. of all taxes)"
    x2, y2 = random.randint(30, 150), random.randint(180, 260)
    w2, h2 = 280, 45
    draw.rectangle([x2, y2, x2 + w2, y2 + h2], outline="darkgreen", width=3)
    draw.text((x2 + 10, y2 + 12), mrp_val, fill="black")
    annotations.append((1, x2, y2, w2, h2))

    # 3. Manufacturer Text & Box (Class 2)
    mfd_val = f"Mfd By: Organic Packaged Goods Pvt Ltd, Plot {random.randint(1, 99)}"
    x3, y3 = random.randint(30, 150), random.randint(310, 390)
    w3, h3 = 340, 45
    draw.rectangle([x3, y3, x3 + w3, y3 + h3], outline="darkred", width=3)
    draw.text((x3 + 10, y3 + 12), mfd_val, fill="black")
    annotations.append((2, x3, y3, w3, h3))

    # 4. Barcode Box (Class 3)
    x4, y4 = random.randint(30, 150), random.randint(440, 500)
    w4, h4 = 180, 50
    draw.rectangle([x4, y4, x4 + w4, y4 + h4], outline="black", width=3)
    # Draw dummy barcode lines
    for bx in range(x4 + 10, x4 + w4 - 10, 6):
        draw.line([(bx, y4 + 5), (bx, y4 + h4 - 5)], fill="black", width=random.choice([2, 3, 4]))
    annotations.append((3, x4, y4, w4, h4))

    # 5. Unit Sale Price Text & Box (Class 4)
    usp_val = f"USP: Rs. {round(random.uniform(0.1, 5.0), 2)}/g"
    x5, y5 = random.randint(320, 400), random.randint(40, 120)
    w5, h5 = 200, 45
    draw.rectangle([x5, y5, x5 + w5, y5 + h5], outline="purple", width=3)
    draw.text((x5 + 10, y5 + 12), usp_val, fill="black")
    annotations.append((4, x5, y5, w5, h5))

    # Save Image
    img_path = f"dataset/images/{split}/sample_{index:03d}.jpg"
    img.save(img_path)

    # Save YOLO format bounding boxes (Normalized: class x_center y_center width height)
    label_path = f"dataset/labels/{split}/sample_{index:03d}.txt"
    with open(label_path, "w") as f:
        for cls_id, x, y, w, h in annotations:
            x_center = (x + w / 2.0) / img_w
            y_center = (y + h / 2.0) / img_h
            norm_w = w / img_w
            norm_h = h / img_h
            f.write(f"{cls_id} {x_center:.6f} {y_center:.6f} {norm_w:.6f} {norm_h:.6f}\n")

if __name__ == "__main__":
    print("Generating synthetic packaging label dataset...")
    for i in range(80):
        generate_sample(i, split="train")
    for i in range(20):
        generate_sample(i, split="val")
    print("Dataset generation complete! Created 80 train and 20 val image/label pairs in dataset/")
