# 🍃 Rice Leaf Disease Classification

End-to-end deep learning pipeline for detecting rice leaf diseases from images, optimized for edge deployment with a companion mobile app.

**Model:** MobileNetV3-Large (4.2M params) | **Classes:** 6 | **ONNX Size:** ~12 MB | **Inference:** ~12 ms/image

---

## Architecture

```
                        PIPELINE OVERVIEW

  ┌─────────────┐    ┌──────────────┐    ┌───────────────┐
  │ Leaf Image  │───>│Preprocessing │───>│  ONNX Runtime  │
  │ (224x224)   │    │ Resize/Norm  │    │  Inference     │
  └─────────────┘    └──────────────┘    └───────┬───────┘
                                                  │
                      ┌──────────────┐    ┌───────▼───────┐
                      │Disease Report│<───│Classification │
                      │ + Confidence │    │   Softmax     │
                      └──────────────┘    └───────────────┘

  Training: PyTorch (MobileNetV3-Large) ──> ONNX Export ──> INT8 Quantization
  Inference: ONNX Runtime (Python CLI, web demo, or React Native mobile app)
```

---

## Dataset

**[Rice Disease Dataset](https://www.kaggle.com/datasets/anshulm257/rice-disease-dataset)** from Kaggle

| Class | Samples | Pathogen |
|-------|---------|----------|
| Bacterial Leaf Blight | ~636 | Xanthomonas oryzae |
| Brown Spot | ~646 | Bipolaris oryzae |
| Healthy Rice Leaf | ~653 | — |
| Leaf Blast | ~634 | Magnaporthe oryzae |
| Leaf Scald | ~628 | Microdochium oryzae |
| Sheath Blight | ~632 | Rhizoctonia solani |

- **Total:** ~3,829 augmented images
- **Split:** 80% train / 10% val / 10% test, stratified
- Images are rice leaf photographs showing disease symptoms or healthy tissue

---

## Approach

### Model Selection: MobileNetV3-Large

Chosen for the best trade-off between accuracy and deployability:

- **~4.2M parameters** — 4x smaller than ResNet-50, fits comfortably on mobile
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
- **Mixed Precision:** FP16 via CUDA AMP for faster GPU training

### Optimization Pipeline

```
PyTorch (.pth)
  └──> ONNX Export (FP32, ~12 MB)
         └──> INT8 Dynamic Quantization (~3.3 MB, ~73% smaller)
         └──> Compact Architecture + INT8 (~3.1 MB, ~75% smaller)
```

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
# Run all cells — ~5 min on T4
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
python predict.py path/to/rice_leaf.jpg

# Verbose output with probability chart
python predict.py path/to/rice_leaf.jpg --verbose
```

### 5. Mobile app

See [mobile_app/README.md](mobile_app/README.md) for React Native setup.

---

## Demo

```
$ python predict.py leaf_blast_sample.jpg --verbose

==================================================
RICE DISEASE CLASSIFICATION RESULT
==================================================
Image:      leaf_blast_sample.jpg
Predicted:  Leaf Blast
Confidence: 92.15%

All class probabilities:
  Leaf Blast           92.15% |███████████████████████████░░░|
  Brown Spot            5.32% |█░░░░░░░░░░░░░░░░░░░░░░░░░░░░░|
  Leaf scald            1.48% |░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░|
  Sheath Blight         0.67% |░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░|
  Bacterial Leaf Blight 0.21% |░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░|
  Healthy Rice Leaf     0.17% |░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░|

==================================================
DISEASE INFO: Leaf Blast
==================================================
Pathogen:        Caused by Magnaporthe oryzae (Pyricularia oryzae)
Symptoms:        Diamond-shaped lesions with gray-white centers and brown borders
Management:      Apply systemic fungicides like tricyclazole or isoprothiolane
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
│   ├── baseline_model.pth      # PyTorch checkpoint
│   ├── baseline_model.onnx     # ONNX FP32
│   ├── rice_classifier.onnx    # ONNX FP32 (for mobile/web)
│   ├── edge_model_int8.onnx    # INT8 quantized
│   └── edge_model_compact.onnx # Compact INT8
├── results/
│   ├── benchmark.json          # Speed & size comparison
│   ├── training_history.png    # Loss/accuracy plots
│   └── confusion_matrix.png   # Test set confusion matrix
├── web_demo/                   # Browser-based demo
│   └── index.html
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

Dataset: [Rice Disease Dataset](https://www.kaggle.com/datasets/anshulm257/rice-disease-dataset) by Anshul M on Kaggle.
