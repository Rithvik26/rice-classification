# Rice Disease Classifier Mobile App

React Native (Expo) app for on-device rice leaf disease detection using ONNX Runtime.

## Features

- Camera capture or gallery image selection
- On-device ONNX Runtime inference (no server needed)
- Real-time classification of 6 rice leaf conditions
- Confidence badge (Excellent / Good / Fair)
- Probability bar chart for all classes
- Disease info cards with pathogen, symptoms, and treatment tips
- Clean agriculture-themed UI (green/earth-tone palette)
- Works on iOS and Android

## Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- For iOS: Xcode 15+ (macOS only)
- For Android: Android Studio with SDK 34+

> **Note:** This app uses `onnxruntime-react-native`, which requires a **development build** (not Expo Go). You must use `expo run:ios` or `expo run:android`.

## Setup

```bash
cd mobile_app

# Install dependencies
npm install

# Generate native projects
npx expo prebuild

# Run on iOS simulator
npx expo run:ios

# Run on Android emulator
npx expo run:android
```

## How It Works

1. **Home Screen** — Choose camera or gallery. The ONNX model is pre-loaded on app launch.
2. **Processing Screen** — Image is resized to 224x224, normalized with ImageNet stats, and fed to ONNX Runtime.
3. **Results Screen** — Shows predicted disease/condition, confidence %, quality badge, probability chart, and disease details.

## Model

The app bundles `rice_classifier.onnx` (FP32 MobileNetV3-Large) in `assets/models/`.

To update the model, replace the file and rebuild:

```bash
cp ../models/rice_classifier.onnx assets/models/
npx expo run:ios   # or run:android
```

## Tech Stack

| Component | Library |
|-----------|---------|
| Framework | React Native + Expo SDK 52 |
| Navigation | React Navigation 7 |
| ML Runtime | onnxruntime-react-native |
| Camera/Gallery | expo-image-picker |
| Image Processing | expo-image-manipulator + jpeg-js |
| Model Assets | expo-asset + expo-file-system |
