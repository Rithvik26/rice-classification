#!/usr/bin/env python3
"""
Rice Disease Classification Inference Script

Standalone inference script using ONNX Runtime (not PyTorch).
Loads the optimized edge ONNX model and predicts rice leaf disease from an image.

Usage:
    python predict.py <image_path>
    python predict.py /path/to/rice_leaf.jpg
"""

import argparse
import os
import sys
import json
import numpy as np
import onnxruntime as ort
from PIL import Image


# Model configuration
MODEL_PATH = "models/baseline_model.onnx"
FALLBACK_MODEL_PATH = "models/edge_model_int8.onnx"
BENCHMARK_PATH = "results/benchmark.json"

# Image preprocessing parameters (ImageNet normalization)
IMAGE_SIZE = 224
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

# Default class names (will be overridden from benchmark.json if available)
DEFAULT_CLASS_NAMES = ['Bacterial Leaf Blight', 'Brown Spot', 'Healthy Rice Leaf', 'Leaf Blast', 'Leaf scald', 'Sheath Blight']

# Disease information for each class
QUALITY_NOTES = {
    'Bacterial Leaf Blight': {
        'origin': 'Caused by Xanthomonas oryzae pv. oryzae',
        'characteristics': 'Water-soaked lesions that turn yellow-white along leaf edges',
        'best_for': 'Use resistant varieties and avoid excess nitrogen fertilization',
        'cooking_tip': 'Apply copper-based bactericides at early stages',
        'quality_indicators': 'Wavy, yellow-white leaf margins with bacterial ooze'
    },
    'Brown Spot': {
        'origin': 'Caused by Bipolaris oryzae (Cochliobolus miyabeanus)',
        'characteristics': 'Oval brown spots with gray centers on leaves and grains',
        'best_for': 'Ensure balanced fertilization, especially potassium and silicon',
        'cooking_tip': 'Use seed treatment with fungicides before sowing',
        'quality_indicators': 'Circular to oval brown lesions with yellow halos on leaves'
    },
    'Healthy Rice Leaf': {
        'origin': 'No pathogen detected',
        'characteristics': 'Uniform green color with no visible lesions or discoloration',
        'best_for': 'Continue regular crop management and monitoring',
        'cooking_tip': 'Maintain proper irrigation and nutrient management',
        'quality_indicators': 'Clean, green, turgid leaves with no spots or wilting'
    },
    'Leaf Blast': {
        'origin': 'Caused by Magnaporthe oryzae (Pyricularia oryzae)',
        'characteristics': 'Diamond-shaped lesions with gray-white centers and brown borders',
        'best_for': 'Apply systemic fungicides like tricyclazole or isoprothiolane',
        'cooking_tip': 'Avoid excessive nitrogen and maintain proper spacing',
        'quality_indicators': 'Spindle-shaped gray lesions often coalescing under severe infection'
    },
    'Leaf scald': {
        'origin': 'Caused by Microdochium oryzae (Rhynchosporium oryzae)',
        'characteristics': 'Zonate lesions with alternating light and dark bands on leaf tips',
        'best_for': 'Use resistant cultivars and balanced fertilization',
        'cooking_tip': 'Apply foliar fungicides when symptoms first appear',
        'quality_indicators': 'Oblong lesions starting from leaf tips with banded pattern'
    },
    'Sheath Blight': {
        'origin': 'Caused by Rhizoctonia solani',
        'characteristics': 'Irregular greenish-gray lesions on leaf sheaths near water line',
        'best_for': 'Reduce planting density and apply validamycin or hexaconazole',
        'cooking_tip': 'Avoid excessive nitrogen and maintain field drainage',
        'quality_indicators': 'Large oval lesions with gray-white center and dark brown border on sheaths'
    }
}


def load_class_names() -> list:
    """Load class names from benchmark.json if available."""
    if os.path.exists(BENCHMARK_PATH):
        try:
            with open(BENCHMARK_PATH, 'r') as f:
                data = json.load(f)
                return data.get('class_names', DEFAULT_CLASS_NAMES)
        except (json.JSONDecodeError, KeyError):
            pass
    return DEFAULT_CLASS_NAMES


def preprocess_image(image_path: str) -> np.ndarray:
    """
    Load and preprocess image for model inference.

    Args:
        image_path: Path to the input image

    Returns:
        Preprocessed image as numpy array with shape (1, 3, 224, 224)
    """
    # Load image
    img = Image.open(image_path).convert('RGB')

    # Resize to model input size
    img = img.resize((IMAGE_SIZE, IMAGE_SIZE), Image.BILINEAR)

    # Convert to numpy array and normalize to [0, 1]
    img_array = np.array(img, dtype=np.float32) / 255.0

    # Apply ImageNet normalization
    img_array = (img_array - MEAN) / STD

    # Transpose from HWC to CHW format
    img_array = img_array.transpose(2, 0, 1)

    # Add batch dimension
    img_array = np.expand_dims(img_array, axis=0)

    return img_array


def softmax(logits: np.ndarray) -> np.ndarray:
    """Apply softmax to convert logits to probabilities."""
    exp_logits = np.exp(logits - np.max(logits, axis=-1, keepdims=True))
    return exp_logits / np.sum(exp_logits, axis=-1, keepdims=True)


def load_model(model_path: str) -> ort.InferenceSession:
    """
    Load ONNX model using ONNX Runtime.

    Args:
        model_path: Path to the ONNX model file

    Returns:
        ONNX Runtime InferenceSession
    """
    # Configure session options for optimal CPU inference
    sess_options = ort.SessionOptions()
    sess_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL

    # Create session with CPU provider
    session = ort.InferenceSession(
        model_path,
        sess_options,
        providers=['CPUExecutionProvider']
    )

    return session


def predict(session: ort.InferenceSession, image_array: np.ndarray, class_names: list) -> tuple:
    """
    Run inference on preprocessed image.

    Args:
        session: ONNX Runtime InferenceSession
        image_array: Preprocessed image array
        class_names: List of class names

    Returns:
        Tuple of (predicted_class, confidence, all_probabilities)
    """
    # Get input name
    input_name = session.get_inputs()[0].name

    # Run inference
    outputs = session.run(None, {input_name: image_array})
    logits = outputs[0][0]

    # Convert to probabilities
    probabilities = softmax(logits)

    # Get prediction
    predicted_idx = np.argmax(probabilities)
    confidence = probabilities[predicted_idx]
    predicted_class = class_names[predicted_idx]

    return predicted_class, confidence, probabilities


def print_quality_assessment(disease_class: str) -> None:
    """Print disease information for the predicted class."""
    if disease_class in QUALITY_NOTES:
        notes = QUALITY_NOTES[disease_class]
        print("\n" + "=" * 50)
        print(f"DISEASE INFO: {disease_class}")
        print("=" * 50)
        print(f"Pathogen:        {notes['origin']}")
        print(f"Symptoms:        {notes['characteristics']}")
        print(f"Management:      {notes['best_for']}")
        print(f"Treatment:       {notes['cooking_tip']}")
        print(f"Visual signs:    {notes['quality_indicators']}")


def main():
    """Main entry point for CLI inference."""
    parser = argparse.ArgumentParser(
        description='Rice Disease Classification Inference using ONNX Runtime',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
    python predict.py rice_leaf.jpg
    python predict.py /path/to/leaf_image.jpg --verbose
    python predict.py image.png --model models/edge_model_compact.onnx
        """
    )
    parser.add_argument(
        'image_path',
        type=str,
        help='Path to the rice leaf image for disease classification'
    )
    parser.add_argument(
        '--model',
        type=str,
        default=None,
        help='Path to ONNX model (default: auto-detect edge model)'
    )
    parser.add_argument(
        '--verbose', '-v',
        action='store_true',
        help='Show detailed output including all class probabilities'
    )
    parser.add_argument(
        '--no-quality',
        action='store_true',
        help='Skip quality assessment notes'
    )

    args = parser.parse_args()

    # Validate image path
    if not os.path.exists(args.image_path):
        print(f"Error: Image file not found: {args.image_path}")
        sys.exit(1)

    # Determine model path
    if args.model:
        model_path = args.model
    elif os.path.exists(MODEL_PATH):
        model_path = MODEL_PATH
    elif os.path.exists(FALLBACK_MODEL_PATH):
        model_path = FALLBACK_MODEL_PATH
    else:
        print("Error: No ONNX model found. Please run optimize_model.py first.")
        print(f"Expected model at: {MODEL_PATH} or {FALLBACK_MODEL_PATH}")
        sys.exit(1)

    if not os.path.exists(model_path):
        print(f"Error: Model file not found: {model_path}")
        sys.exit(1)

    # Load class names
    class_names = load_class_names()

    if args.verbose:
        print(f"\nLoading model: {model_path}")
        print(f"Classes: {class_names}")

    # Load model
    try:
        session = load_model(model_path)
    except Exception as e:
        print(f"Error loading model: {e}")
        sys.exit(1)

    # Preprocess image
    if args.verbose:
        print(f"Processing image: {args.image_path}")

    try:
        image_array = preprocess_image(args.image_path)
    except Exception as e:
        print(f"Error processing image: {e}")
        sys.exit(1)

    # Run inference
    predicted_class, confidence, probabilities = predict(session, image_array, class_names)

    # Print results
    print("\n" + "=" * 50)
    print("RICE DISEASE CLASSIFICATION RESULT")
    print("=" * 50)
    print(f"Image:      {os.path.basename(args.image_path)}")
    print(f"Predicted:  {predicted_class}")
    print(f"Confidence: {confidence * 100:.2f}%")

    if args.verbose:
        print("\nAll class probabilities:")
        sorted_indices = np.argsort(probabilities)[::-1]
        for idx in sorted_indices:
            bar_length = int(probabilities[idx] * 30)
            bar = "█" * bar_length + "░" * (30 - bar_length)
            print(f"  {class_names[idx]:<12} {probabilities[idx]*100:6.2f}% |{bar}|")

    # Print quality assessment
    if not args.no_quality:
        print_quality_assessment(predicted_class)

    print()
    return predicted_class, confidence


if __name__ == "__main__":
    main()
