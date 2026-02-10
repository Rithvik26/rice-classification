#!/usr/bin/env python3
"""
Model Optimization Script for Rice Classification

This script:
1. Loads the trained baseline PyTorch model
2. Exports to ONNX format
3. Applies INT8 dynamic quantization using ONNX Runtime
4. Creates a compact model variant for edge deployment
5. Benchmarks inference speed
6. Saves comparison results to JSON
"""

import os
import json
import time
import numpy as np
import torch
import torch.nn as nn
from torchvision import models
import onnx
import onnxruntime as ort
from onnxruntime.quantization import quantize_dynamic, QuantType


# Configuration
MODELS_DIR = "models"
RESULTS_DIR = "results"
BASELINE_PATH = os.path.join(MODELS_DIR, "baseline_model.pth")
ONNX_PATH = os.path.join(MODELS_DIR, "baseline_model.onnx")
ONNX_INT8_PATH = os.path.join(MODELS_DIR, "edge_model_int8.onnx")
ONNX_COMPACT_PATH = os.path.join(MODELS_DIR, "edge_model_compact.onnx")
BENCHMARK_PATH = os.path.join(RESULTS_DIR, "benchmark.json")

# Model configuration
NUM_CLASSES = 6
IMAGE_SIZE = 224
BENCHMARK_RUNS = 100


def create_model(num_classes: int) -> nn.Module:
    """Create MobileNetV3-Small model with custom classifier head."""
    model = models.mobilenet_v3_small(weights=None)
    in_features = model.classifier[0].in_features
    model.classifier = nn.Sequential(
        nn.Linear(in_features, 256),
        nn.Hardswish(inplace=True),
        nn.Dropout(p=0.2, inplace=True),
        nn.Linear(256, num_classes)
    )
    return model


def create_compact_model(num_classes: int) -> nn.Module:
    """Create a more compact MobileNetV3-Small with reduced classifier."""
    model = models.mobilenet_v3_small(weights=None)
    in_features = model.classifier[0].in_features
    # Minimal classifier for edge deployment
    model.classifier = nn.Sequential(
        nn.Linear(in_features, 64),
        nn.Hardswish(inplace=True),
        nn.Linear(64, num_classes)
    )
    return model


def get_file_size_mb(filepath: str) -> float:
    """Get file size in megabytes."""
    return os.path.getsize(filepath) / (1024 * 1024)


def export_to_onnx(model: nn.Module, output_path: str, opset_version: int = 17) -> None:
    """Export PyTorch model to ONNX format using the legacy exporter for compatibility."""
    model.eval()
    dummy_input = torch.randn(1, 3, IMAGE_SIZE, IMAGE_SIZE)

    torch.onnx.export(
        model,
        dummy_input,
        output_path,
        export_params=True,
        opset_version=opset_version,
        do_constant_folding=True,
        input_names=['input'],
        output_names=['output'],
        dynamic_axes={
            'input': {0: 'batch_size'},
            'output': {0: 'batch_size'}
        },
        dynamo=False  # Use legacy exporter for ONNX Runtime quantization compatibility
    )

    # Verify the exported model
    onnx_model = onnx.load(output_path)
    onnx.checker.check_model(onnx_model)
    print(f"ONNX model exported and verified: {output_path}")


def quantize_onnx_model(input_path: str, output_path: str) -> None:
    """Apply INT8 dynamic quantization to ONNX model."""
    # Pre-process model for quantization (shape inference + optimization)
    from onnxruntime.quantization import quant_pre_process
    preproc_path = input_path.replace(".onnx", "_preproc.onnx")
    quant_pre_process(input_path, preproc_path)

    quantize_dynamic(
        model_input=preproc_path,
        model_output=output_path,
        weight_type=QuantType.QUInt8,
        per_channel=True,   # Per-channel preserves accuracy better
        reduce_range=False
    )
    # Clean up preprocessed file
    if os.path.exists(preproc_path):
        os.remove(preproc_path)
    print(f"Quantized model saved: {output_path}")


def benchmark_onnx(model_path: str, num_runs: int = 100) -> dict:
    """Benchmark ONNX model inference speed on CPU."""
    # Create session with CPU provider only
    sess_options = ort.SessionOptions()
    sess_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    sess_options.intra_op_num_threads = 1  # Single-threaded for fair comparison

    session = ort.InferenceSession(
        model_path,
        sess_options,
        providers=['CPUExecutionProvider']
    )

    # Prepare input
    input_name = session.get_inputs()[0].name
    dummy_input = np.random.randn(1, 3, IMAGE_SIZE, IMAGE_SIZE).astype(np.float32)

    # Warmup runs
    for _ in range(10):
        session.run(None, {input_name: dummy_input})

    # Timed runs
    times = []
    for _ in range(num_runs):
        start = time.perf_counter()
        session.run(None, {input_name: dummy_input})
        end = time.perf_counter()
        times.append((end - start) * 1000)  # Convert to milliseconds

    return {
        'mean_ms': np.mean(times),
        'std_ms': np.std(times),
        'min_ms': np.min(times),
        'max_ms': np.max(times),
        'median_ms': np.median(times)
    }


def transfer_weights_to_compact(baseline_model: nn.Module, compact_model: nn.Module) -> nn.Module:
    """Transfer backbone weights from baseline to compact model."""
    # Copy feature extractor weights (everything except classifier)
    baseline_state = baseline_model.state_dict()
    compact_state = compact_model.state_dict()

    # Copy only matching keys (backbone weights)
    for key in compact_state.keys():
        if key in baseline_state and compact_state[key].shape == baseline_state[key].shape:
            compact_state[key] = baseline_state[key]

    compact_model.load_state_dict(compact_state)
    return compact_model


def main():
    """Main optimization pipeline."""
    print("=" * 60)
    print("RICE DISEASE CLASSIFICATION MODEL OPTIMIZATION")
    print("=" * 60)

    # Create directories
    os.makedirs(MODELS_DIR, exist_ok=True)
    os.makedirs(RESULTS_DIR, exist_ok=True)

    # Check if baseline model exists
    if not os.path.exists(BASELINE_PATH):
        print(f"\nERROR: Baseline model not found at {BASELINE_PATH}")
        print("Please run training.ipynb first to create the baseline model.")
        return

    # Load baseline PyTorch model
    print("\n1. Loading baseline PyTorch model...")
    device = torch.device('cpu')
    checkpoint = torch.load(BASELINE_PATH, map_location=device, weights_only=False)

    model = create_model(NUM_CLASSES)
    model.load_state_dict(checkpoint['model_state_dict'])
    model.eval()

    class_names = checkpoint.get('class_names', ['Bacterial Leaf Blight', 'Brown Spot', 'Healthy Rice Leaf', 'Leaf Blast', 'Leaf scald', 'Sheath Blight'])
    print(f"   Loaded model with val_acc: {checkpoint.get('val_acc', 'N/A'):.2f}%")
    print(f"   Classes: {class_names}")

    # Export baseline to ONNX
    print("\n2. Exporting baseline model to ONNX...")
    export_to_onnx(model, ONNX_PATH)
    baseline_onnx_size = get_file_size_mb(ONNX_PATH)
    print(f"   Baseline ONNX size: {baseline_onnx_size:.2f} MB")

    # Quantize to INT8
    print("\n3. Applying INT8 dynamic quantization...")
    quantize_onnx_model(ONNX_PATH, ONNX_INT8_PATH)
    int8_size = get_file_size_mb(ONNX_INT8_PATH)
    print(f"   INT8 model size: {int8_size:.2f} MB")

    # Create compact model for edge (smaller classifier)
    print("\n4. Creating compact edge model...")
    compact_model = create_compact_model(NUM_CLASSES)
    compact_model = transfer_weights_to_compact(model, compact_model)
    compact_model.eval()

    # Export compact model
    compact_fp32_path = os.path.join(MODELS_DIR, "compact_fp32_temp.onnx")
    export_to_onnx(compact_model, compact_fp32_path)

    # Quantize compact model
    quantize_onnx_model(compact_fp32_path, ONNX_COMPACT_PATH)
    compact_size = get_file_size_mb(ONNX_COMPACT_PATH)
    print(f"   Compact INT8 model size: {compact_size:.2f} MB")

    # Clean up temp file
    if os.path.exists(compact_fp32_path):
        os.remove(compact_fp32_path)

    # Print file sizes summary
    print("\n" + "=" * 60)
    print("MODEL SIZE COMPARISON")
    print("=" * 60)
    print(f"{'Model':<30} {'Size (MB)':<15} {'Reduction':<15}")
    print("-" * 60)
    print(f"{'Baseline ONNX (FP32)':<30} {baseline_onnx_size:<15.3f} {'--':<15}")
    print(f"{'INT8 Quantized':<30} {int8_size:<15.3f} {f'{(1-int8_size/baseline_onnx_size)*100:.1f}%':<15}")
    print(f"{'Compact INT8 (Edge)':<30} {compact_size:<15.3f} {f'{(1-compact_size/baseline_onnx_size)*100:.1f}%':<15}")

    # Check if under 1MB
    if compact_size < 1.0:
        print(f"\n*** Compact model is under 1MB target! ***")
        edge_model_path = ONNX_COMPACT_PATH
    else:
        print(f"\n*** Using INT8 model for edge deployment ***")
        edge_model_path = ONNX_INT8_PATH

    # Benchmark inference
    print("\n" + "=" * 60)
    print(f"INFERENCE BENCHMARK ({BENCHMARK_RUNS} runs on CPU)")
    print("=" * 60)

    print("\nBenchmarking baseline ONNX model...")
    baseline_bench = benchmark_onnx(ONNX_PATH, BENCHMARK_RUNS)
    print(f"   Mean: {baseline_bench['mean_ms']:.2f} ms")
    print(f"   Std:  {baseline_bench['std_ms']:.2f} ms")

    print("\nBenchmarking INT8 quantized model...")
    int8_bench = benchmark_onnx(ONNX_INT8_PATH, BENCHMARK_RUNS)
    print(f"   Mean: {int8_bench['mean_ms']:.2f} ms")
    print(f"   Std:  {int8_bench['std_ms']:.2f} ms")

    print("\nBenchmarking compact INT8 model...")
    compact_bench = benchmark_onnx(ONNX_COMPACT_PATH, BENCHMARK_RUNS)
    print(f"   Mean: {compact_bench['mean_ms']:.2f} ms")
    print(f"   Std:  {compact_bench['std_ms']:.2f} ms")

    speedup_int8 = baseline_bench['mean_ms'] / int8_bench['mean_ms']
    speedup_compact = baseline_bench['mean_ms'] / compact_bench['mean_ms']

    print("\n" + "-" * 60)
    print(f"{'Model':<30} {'Mean (ms)':<12} {'Speedup':<12}")
    print("-" * 60)
    print(f"{'Baseline ONNX':<30} {baseline_bench['mean_ms']:<12.2f} {'1.00x':<12}")
    print(f"{'INT8 Quantized':<30} {int8_bench['mean_ms']:<12.2f} {f'{speedup_int8:.2f}x':<12}")
    print(f"{'Compact INT8':<30} {compact_bench['mean_ms']:<12.2f} {f'{speedup_compact:.2f}x':<12}")

    # Save benchmark results to JSON
    benchmark_results = {
        'class_names': class_names,
        'image_size': IMAGE_SIZE,
        'benchmark_runs': BENCHMARK_RUNS,
        'models': {
            'baseline_onnx': {
                'path': ONNX_PATH,
                'size_mb': round(baseline_onnx_size, 3),
                'inference_ms': {
                    'mean': round(baseline_bench['mean_ms'], 3),
                    'std': round(baseline_bench['std_ms'], 3),
                    'min': round(baseline_bench['min_ms'], 3),
                    'max': round(baseline_bench['max_ms'], 3),
                    'median': round(baseline_bench['median_ms'], 3)
                }
            },
            'int8_quantized': {
                'path': ONNX_INT8_PATH,
                'size_mb': round(int8_size, 3),
                'size_reduction_pct': round((1 - int8_size / baseline_onnx_size) * 100, 1),
                'inference_ms': {
                    'mean': round(int8_bench['mean_ms'], 3),
                    'std': round(int8_bench['std_ms'], 3),
                    'min': round(int8_bench['min_ms'], 3),
                    'max': round(int8_bench['max_ms'], 3),
                    'median': round(int8_bench['median_ms'], 3)
                },
                'speedup': round(speedup_int8, 2)
            },
            'compact_int8': {
                'path': ONNX_COMPACT_PATH,
                'size_mb': round(compact_size, 3),
                'size_reduction_pct': round((1 - compact_size / baseline_onnx_size) * 100, 1),
                'inference_ms': {
                    'mean': round(compact_bench['mean_ms'], 3),
                    'std': round(compact_bench['std_ms'], 3),
                    'min': round(compact_bench['min_ms'], 3),
                    'max': round(compact_bench['max_ms'], 3),
                    'median': round(compact_bench['median_ms'], 3)
                },
                'speedup': round(speedup_compact, 2)
            }
        },
        'recommended_edge_model': os.path.basename(edge_model_path)
    }

    with open(BENCHMARK_PATH, 'w') as f:
        json.dump(benchmark_results, f, indent=2)

    print(f"\n*** Benchmark results saved to {BENCHMARK_PATH} ***")

    print("\n" + "=" * 60)
    print("OPTIMIZATION COMPLETE")
    print("=" * 60)
    print(f"\nGenerated files:")
    print(f"  - {ONNX_PATH} ({baseline_onnx_size:.2f} MB)")
    print(f"  - {ONNX_INT8_PATH} ({int8_size:.2f} MB)")
    print(f"  - {ONNX_COMPACT_PATH} ({compact_size:.2f} MB)")
    print(f"  - {BENCHMARK_PATH}")
    print(f"\nRecommended for edge deployment: {os.path.basename(edge_model_path)}")


if __name__ == "__main__":
    main()
