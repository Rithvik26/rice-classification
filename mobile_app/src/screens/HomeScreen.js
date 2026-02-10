import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { COLORS, SHADOWS } from '../constants/theme';
import { loadModel } from '../services/inference';

export default function HomeScreen({ navigation }) {
  const [modelReady, setModelReady] = useState(false);
  const [loading, setLoading] = useState(true);

  // Pre-load the ONNX model on app start
  useEffect(() => {
    loadModel()
      .then(() => {
        setModelReady(true);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Model load error:', err);
        setLoading(false);
      });
  }, []);

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      alert('Camera permission is required to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      navigation.navigate('Processing', { imageUri: result.assets[0].uri });
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('Gallery permission is required to pick images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      navigation.navigate('Processing', { imageUri: result.assets[0].uri });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.icon}>🍃</Text>
          <Text style={styles.title}>Rice Disease Classifier</Text>
          <Text style={styles.subtitle}>
            Detect rice leaf diseases instantly using AI
          </Text>
        </View>

        {/* Info card */}
        <View style={[styles.infoCard, SHADOWS.card]}>
          <Text style={styles.infoTitle}>Detectable Conditions</Text>
          <View style={styles.varietyList}>
            {['Bacterial Leaf Blight', 'Brown Spot', 'Healthy', 'Leaf Blast', 'Leaf Scald', 'Sheath Blight'].map(
              (name) => (
                <View key={name} style={styles.varietyChip}>
                  <Text style={styles.varietyText}>{name}</Text>
                </View>
              )
            )}
          </View>
          <Text style={styles.infoDetail}>
            Powered by MobileNetV3 + ONNX Runtime{'\n'}
            On-device inference — no internet needed
          </Text>
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading AI model...</Text>
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={[styles.button, styles.cameraBtn, SHADOWS.button]}
                onPress={takePhoto}
                disabled={!modelReady}
              >
                <Text style={styles.buttonIcon}>📷</Text>
                <Text style={styles.buttonText}>Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.galleryBtn, SHADOWS.card]}
                onPress={pickImage}
                disabled={!modelReady}
              >
                <Text style={styles.buttonIcon}>🖼️</Text>
                <Text style={styles.galleryBtnText}>Pick from Gallery</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  icon: {
    fontSize: 56,
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  varietyList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  varietyChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  varietyText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  infoDetail: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  actions: {
    gap: 14,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 10,
  },
  cameraBtn: {
    backgroundColor: COLORS.primary,
  },
  galleryBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  buttonIcon: {
    fontSize: 22,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
  },
  galleryBtnText: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: '700',
  },
  loadingContainer: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 20,
  },
  loadingText: {
    fontSize: 15,
    color: COLORS.textMuted,
  },
});
