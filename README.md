# 🌾 Rice Variety Classification

End-to-end deep learning pipeline for classifying rice grain images into 5 varieties, optimized for edge deployment with a companion mobile app.

**Model:** MobileNetV3-Small (1M params) | **Accuracy:** 97.4% | **ONNX Size:** 4.1 MB | **Inference:** ~5 ms/image

---

## Architecture

```
                        PIPELINE OVERVIEW

  ┌─────────────┐    ┌──────────────┐    ┌───────────────┐
  │ Image Input │───>│Preprocessing │───>│  ONNX Runtime  │
  │ (224x224)   │    │ Resize/Norm  │    │  Inference     │
  └─────────────┘    └──────────────┘    └───────┬───────┘
                                                  │
                      ┌──────────────┐    ┌───────▼───────┐
                      │Quality Report│<───│Classification │
                      │ + Confidence │    │   Softmax     │
                      └──────────────┘    └───────────────┘

  Training: PyTorch (MobileNetV3-Small) ──> ONNX Export ──> INT8 Quantization
  Inference: ONNX Runtime (Python CLI or React Native mobile app)
```

---

## Dataset

**[Rice Image Dataset](https://www.kaggle.com/datasets/muratkokludataset/rice-image-dataset)** from Kaggle

| Variety | Samples | Origin |
|---------|---------|--------|
| Arborio | 15,000 | Italy |
| Basmati | 15,000 | India/Pakistan |
| Ipsala | 15,000 | Turkey |
| Jasmine | 15,000 | Thailand |
| Karacadag | 15,000 | Turkey |

- **Total:** 75,000 images
- **Split:** 80% train (60K) / 10% val (7.5K) / 10% test (7.5K), stratified
- Images are individual rice grains photographed on a controlled background

---

## Approach

### Model Selection: MobileNetV3-Small

Chosen for the best trade-off between accuracy and deployability:

- **~1M parameters** — 10x smaller than ResNet-50, fits comfortably on mobile
- **Pretrained on ImageNet** — strong transfer learning features
- **Hardware-efficient blocks** — inverted residuals with squeeze-and-excitation, designed for mobile inference

### Training Strategy: Two-Phase Transfer Learning

| Phase | Epochs | What trains | Learning Rate | Purpose |
|-------|--------|-------------|---------------|---------|
| **Phase 1** | 10 | Classifier head only | 1e-3 | Backbone frozen — learn task-specific features fast |
| **Phase 2** | 10 | Full model | 1e-5 | Gentle fine-tuning — refine without destroying pretrained features |

- **Optimizer:** Adam with weight decay 1e-4
- **LR Schedule:** Cosine annealing (per phase)
- **Augmentations:** Random crop, flip (H+V), rotation (15 deg), color jitter
- **Mixed Precision:** FP16 via CUDA AMP for 2x faster GPU training

### Optimization Pipeline

```
PyTorch (.pth, 12.5 MB)
  └──> ONNX Export (FP32, 4.1 MB)
         └──> INT8 Dynamic Quantization (1.2 MB, ~71% smaller)
         └──> Compact Architecture + INT8 (1.1 MB, ~74% smaller)
```

---

## Trade-off Analysis

Benchmarked on Apple M1 / 8 GB RAM, ONNX Runtime 1.24, single-threaded CPU inference:

| Metric | Baseline (FP32) | Edge INT8 | Compact INT8 |
|--------|----------------|-----------|--------------|
| **Format** | ONNX | ONNX (quantized) | ONNX (quantized) |
| **File Size** | 4.11 MB | 1.19 MB | 1.09 MB |
| **Size Reduction** | — | 71.0% | 73.6% |
| **Inference Speed** | 5.10 ms | 7.42 ms | 6.49 ms |
| **Accuracy** | ~97% (full precision) | Reduced (quantization artifacts) | Reduced |
| **Recommended For** | Server / Desktop | Size-constrained edge | Ultra-compact edge |

> **Note:** INT8 quantization trades some accuracy for ~71% size reduction. The FP32 baseline ONNX at 4.1 MB is recommended for most deployments — it's already very small and maintains full accuracy.

---

## Setup & Run

### Prerequisites

- Python 3.9+
- pip

### 1. Clone and install

```bash
git clone <repo-url>
cd rice_classification
pip install -r requirements.txt
```

### 2. Train the model

Open `training.ipynb` in Google Colab (or locally) with a GPU runtime:

```
# On Colab: Runtime > Change runtime type > GPU (T4)
# Run all cells — ~10-15 min on T4
```

Download the trained `baseline_model.pth` and place it in `models/`.

### 3. Optimize for deployment

```bash
python optimize_model.py
```

Generates ONNX models + benchmark results in `models/` and `results/`.

### 4. Run inference

```bash
# Single image prediction
python predict.py path/to/rice_image.jpg

# Verbose output with probability chart
python predict.py path/to/rice_image.jpg --verbose
```

### 5. Mobile app

See [mobile_app/README.md](mobile_app/README.md) for React Native setup.

---

## Demo

```
$ python predict.py sample_basmati.jpg --verbose

==================================================
RICE CLASSIFICATION RESULT
==================================================
Image:      sample_basmati.jpg
Predicted:  Basmati
Confidence: 85.93%

All class probabilities:
  Basmati       85.93% |█████████████████████████░░░░░|
  Jasmine       14.07% |████░░░░░░░░░░░░░░░░░░░░░░░░░░|
  Arborio        0.00% |░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░|
  Ipsala         0.00% |░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░|
  Karacadag      0.00% |░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░|

==================================================
QUALITY ASSESSMENT: Basmati
==================================================
Origin:          India and Pakistan (Himalayan foothills)
Characteristics: Extra-long, slender grain with distinctive aroma
Best for:        Biryani, pilaf, served with curries
```

---

## Project Structure

```
rice_classification/
├── README.md               # This file
├── requirements.txt        # Python dependencies
├── .gitignore
├── training.ipynb          # Training notebook (Colab-ready)
├── optimize_model.py       # ONNX export + quantization + benchmarks
├── predict.py              # CLI inference with ONNX Runtime
├── models/
│   ├── baseline_model.pth      # PyTorch checkpoint (12.5 MB)
│   ├── baseline_model.onnx     # ONNX FP32 (4.1 MB)
│   ├── rice_classifier.onnx    # ONNX FP32 embedded weights (4.1 MB)
│   ├── edge_model_int8.onnx    # INT8 quantized (1.2 MB)
│   └── edge_model_compact.onnx # Compact INT8 (1.1 MB)
├── results/
│   ├── benchmark.json          # Speed & size comparison
│   ├── training_history.png    # Loss/accuracy plots
│   └── confusion_matrix.png   # Test set confusion matrix
└── mobile_app/                 # React Native (Expo) mobile app
    ├── App.js
    ├── package.json
    ├── src/
    │   ├── screens/            # Home, Processing, Results
    │   ├── components/         # ConfidenceBar, QualityBadge
    │   ├── services/           # ONNX inference engine
    │   └── constants/          # Theme, class labels
    └── assets/models/          # Bundled ONNX model
```

---

## License

MIT License. See [LICENSE](LICENSE) for details.

Dataset citation: Koklu, M., Cinar, I., & Taspinar, Y. S. (2021). Classification of rice varieties with deep learning methods. *Computers and Electronics in Agriculture*, 187, 106285.
