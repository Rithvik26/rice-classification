import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { COLORS, SHADOWS, QUALITY_NOTES } from '../constants/theme';
import { getQualityBadge } from '../services/inference';
import ConfidenceBar from '../components/ConfidenceBar';
import QualityBadge from '../components/QualityBadge';

export default function ResultsScreen({ route, navigation }) {
  const { imageUri, result } = route.params;
  const { predictedClass, confidence, allResults } = result;
  const badge = getQualityBadge(confidence);
  const notes = QUALITY_NOTES[predictedClass] || {};

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
        {/* Image preview */}
        <View style={[styles.imageCard, SHADOWS.card]}>
          <Image source={{ uri: imageUri }} style={styles.image} />
        </View>

        {/* Prediction result */}
        <View style={[styles.resultCard, SHADOWS.card]}>
          <View style={styles.resultHeader}>
            <View style={styles.resultLeft}>
              <Text style={styles.resultLabel}>Predicted Condition</Text>
              <Text style={styles.resultClass}>{predictedClass}</Text>
              <Text style={styles.resultConf}>
                {(confidence * 100).toFixed(1)}% confidence
              </Text>
            </View>
            <QualityBadge label={badge.label} colorKey={badge.color} />
          </View>
        </View>

        {/* Probability chart */}
        <View style={[styles.chartCard, SHADOWS.card]}>
          <Text style={styles.sectionTitle}>All Probabilities</Text>
          {allResults.map((item, idx) => (
            <ConfidenceBar
              key={item.name}
              name={item.name}
              probability={item.probability}
              isTop={idx === 0}
            />
          ))}
        </View>

        {/* Quality notes */}
        <View style={[styles.notesCard, SHADOWS.card]}>
          <Text style={styles.sectionTitle}>About {predictedClass}</Text>
          {notes.origin && (
            <InfoRow icon="🦠" label="Pathogen" value={notes.origin} />
          )}
          {notes.characteristics && (
            <InfoRow icon="🔍" label="Symptoms" value={notes.characteristics} />
          )}
          {notes.bestFor && (
            <InfoRow icon="🛡️" label="Management" value={notes.bestFor} />
          )}
          {notes.tip && (
            <InfoRow icon="💊" label="Treatment" value={notes.tip} />
          )}
        </View>

        {/* Classify another */}
        <TouchableOpacity
          style={[styles.retryBtn, SHADOWS.button]}
          onPress={() => navigation.popToTop()}
        >
          <Text style={styles.retryText}>Classify Another</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  imageCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  image: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  resultCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  resultLeft: {
    flex: 1,
  },
  resultLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  resultClass: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 4,
  },
  resultConf: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  chartCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  notesCard: {
    backgroundColor: COLORS.earthSoft,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  infoIcon: {
    fontSize: 18,
    marginRight: 10,
    marginTop: 1,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.earth,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  retryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  retryText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
  },
});
