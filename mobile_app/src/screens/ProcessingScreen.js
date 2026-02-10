import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, SafeAreaView } from 'react-native';
import { COLORS } from '../constants/theme';
import { classifyImage } from '../services/inference';

export default function ProcessingScreen({ route, navigation }) {
  const { imageUri } = route.params;

  useEffect(() => {
    let cancelled = false;

    classifyImage(imageUri)
      .then((result) => {
        if (!cancelled) {
          navigation.replace('Results', { imageUri, result });
        }
      })
      .catch((err) => {
        console.error('Classification error:', err);
        if (!cancelled) {
          alert('Classification failed. Please try again.');
          navigation.goBack();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [imageUri, navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.icon}>🔬</Text>
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.spinner} />
        <Text style={styles.title}>Analyzing Rice</Text>
        <Text style={styles.subtitle}>
          Running on-device classification...
        </Text>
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
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  icon: {
    fontSize: 56,
    marginBottom: 24,
  },
  spinner: {
    marginBottom: 20,
    transform: [{ scale: 1.3 }],
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textMuted,
  },
});
