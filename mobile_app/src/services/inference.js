/**
 * ONNX Runtime inference service for rice classification.
 *
 * Handles model loading, image preprocessing, and prediction.
 */
import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { Asset } from 'expo-asset';
import { Buffer } from 'buffer';
import jpeg from 'jpeg-js';
import { CLASS_NAMES } from '../constants/theme';

const IMAGE_SIZE = 224;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

let session = null;

/**
 * Load the ONNX model from bundled assets.
 * Creates a persistent InferenceSession.
 */
export async function loadModel() {
  if (session) return session;

  // Load the bundled model asset
  const modelAsset = Asset.fromModule(
    require('../../assets/models/rice_classifier.onnx')
  );
  await modelAsset.downloadAsync();

  // Copy to a local path that ONNX Runtime can read
  const modelPath = `${FileSystem.documentDirectory}rice_classifier.onnx`;
  const fileInfo = await FileSystem.getInfoAsync(modelPath);

  if (!fileInfo.exists) {
    await FileSystem.copyAsync({
      from: modelAsset.localUri,
      to: modelPath,
    });
  }

  session = await InferenceSession.create(modelPath);
  console.log('ONNX model loaded successfully');
  return session;
}

/**
 * Preprocess an image URI into a normalized float32 tensor.
 *
 * Steps: resize to 224x224 -> decode JPEG -> normalize with ImageNet stats
 *        -> convert HWC to CHW layout
 *
 * @param {string} imageUri - URI of the image to process
 * @returns {Tensor} Float32 tensor with shape [1, 3, 224, 224]
 */
export async function preprocessImage(imageUri) {
  // Resize to 224x224 and convert to JPEG
  const manipulated = await ImageManipulator.manipulateAsync(
    imageUri,
    [{ resize: { width: IMAGE_SIZE, height: IMAGE_SIZE } }],
    { format: ImageManipulator.SaveFormat.JPEG, base64: true }
  );

  // Decode JPEG to raw pixel data
  const rawData = Buffer.from(manipulated.base64, 'base64');
  const { data: pixels, width, height } = jpeg.decode(rawData, { useTArray: true });

  // Create CHW float32 array with ImageNet normalization
  const float32Data = new Float32Array(3 * IMAGE_SIZE * IMAGE_SIZE);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4; // RGBA
      const dstIdx = y * width + x;

      // Normalize: (pixel/255 - mean) / std, in CHW order
      float32Data[0 * IMAGE_SIZE * IMAGE_SIZE + dstIdx] =
        (pixels[srcIdx] / 255.0 - MEAN[0]) / STD[0];     // R
      float32Data[1 * IMAGE_SIZE * IMAGE_SIZE + dstIdx] =
        (pixels[srcIdx + 1] / 255.0 - MEAN[1]) / STD[1]; // G
      float32Data[2 * IMAGE_SIZE * IMAGE_SIZE + dstIdx] =
        (pixels[srcIdx + 2] / 255.0 - MEAN[2]) / STD[2]; // B
    }
  }

  return new Tensor('float32', float32Data, [1, 3, IMAGE_SIZE, IMAGE_SIZE]);
}

/**
 * Apply softmax to convert logits to probabilities.
 */
function softmax(logits) {
  const maxLogit = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - maxLogit));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

/**
 * Run inference on an image and return classification results.
 *
 * @param {string} imageUri - URI of the image
 * @returns {Object} { predictedClass, confidence, probabilities, allResults }
 */
export async function classifyImage(imageUri) {
  const model = await loadModel();
  const inputTensor = await preprocessImage(imageUri);

  // Run inference
  const inputName = model.inputNames[0];
  const results = await model.run({ [inputName]: inputTensor });
  const outputName = model.outputNames[0];
  const logits = Array.from(results[outputName].data);

  // Convert to probabilities
  const probabilities = softmax(logits);
  const maxIdx = probabilities.indexOf(Math.max(...probabilities));

  // Build sorted results
  const allResults = CLASS_NAMES.map((name, idx) => ({
    name,
    probability: probabilities[idx],
  })).sort((a, b) => b.probability - a.probability);

  return {
    predictedClass: CLASS_NAMES[maxIdx],
    confidence: probabilities[maxIdx],
    probabilities,
    allResults,
  };
}

/**
 * Get quality assessment based on confidence level.
 */
export function getQualityBadge(confidence) {
  if (confidence >= 0.9) return { label: 'Excellent', color: 'excellent' };
  if (confidence >= 0.7) return { label: 'Good', color: 'good' };
  return { label: 'Fair', color: 'fair' };
}
