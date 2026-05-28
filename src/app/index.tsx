import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { classifyInsect, type Prediction } from '@/lib/insect-classifier';

const ACCENT = '#208AEF';
type Status = 'idle' | 'loading' | 'done' | 'error';

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);

  const runClassification = useCallback(async (asset: ImagePicker.ImagePickerAsset) => {
    setImageUri(asset.uri);
    setPredictions([]);
    setError(null);
    setStatus('loading');
    try {
      const result = await classifyInsect({
        uri: asset.uri,
        mimeType: asset.mimeType,
      });
      setPredictions(result);
      setStatus('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setStatus('error');
    }
  }, []);

  const takePhoto = useCallback(async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Camera permission needed',
        'Allow camera access in your settings to take a photo of an insect.',
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled) {
      runClassification(result.assets[0]);
    }
  }, [runClassification]);

  const pickImage = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled) {
      runClassification(result.assets[0]);
    }
  }, [runClassification]);

  const isLoading = status === 'loading';

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + Spacing.four, paddingBottom: insets.bottom + BottomTabInset + Spacing.four },
      ]}>
      <View style={styles.inner}>
        <ThemedText type="subtitle">Insect Classifier</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.subtitle}>
          Snap or pick a photo to identify it among 4006 European species.
        </ThemedText>

        <ThemedView type="backgroundElement" style={styles.previewCard}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.preview} contentFit="cover" />
          ) : (
            <ThemedText themeColor="textSecondary">No photo yet</ThemedText>
          )}
        </ThemedView>

        <View style={styles.actions}>
          <Pressable
            onPress={takePhoto}
            disabled={isLoading}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: ACCENT },
              (pressed || isLoading) && styles.pressed,
            ]}>
            <ThemedText style={styles.primaryLabel}>Take photo</ThemedText>
          </Pressable>
          <Pressable
            onPress={pickImage}
            disabled={isLoading}
            style={({ pressed }) => [(pressed || isLoading) && styles.pressed]}>
            <ThemedView type="backgroundElement" style={styles.button}>
              <ThemedText>Choose from gallery</ThemedText>
            </ThemedView>
          </Pressable>
        </View>

        {isLoading && (
          <View style={styles.statusRow}>
            <ActivityIndicator color={ACCENT} />
            <ThemedText themeColor="textSecondary">Identifying…</ThemedText>
          </View>
        )}

        {status === 'error' && error && (
          <ThemedView type="backgroundElement" style={styles.errorCard}>
            <ThemedText style={styles.errorText}>{error}</ThemedText>
          </ThemedView>
        )}

        {status === 'done' && predictions.length === 0 && (
          <ThemedText themeColor="textSecondary">No predictions returned.</ThemedText>
        )}

        {predictions.length > 0 && (
          <View style={styles.results}>
            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.resultsHeading}>
              TOP PREDICTIONS
            </ThemedText>
            {predictions.map((p, index) => (
              <ThemedView
                key={p.taxon_id}
                type={index === 0 ? 'backgroundSelected' : 'backgroundElement'}
                style={styles.resultRow}>
                <View style={styles.resultText}>
                  <ThemedText style={styles.scientificName}>{p.scientific_name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    taxon {p.taxon_id}
                  </ThemedText>
                  <View style={[styles.scoreTrack, { backgroundColor: theme.background }]}>
                    <View
                      style={[
                        styles.scoreFill,
                        { width: `${Math.max(2, Math.round(p.score * 100))}%`, backgroundColor: ACCENT },
                      ]}
                    />
                  </View>
                </View>
                <ThemedText type="smallBold" style={styles.scoreValue}>
                  {(p.score * 100).toFixed(1)}%
                </ThemedText>
              </ThemedView>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  subtitle: {
    marginBottom: Spacing.one,
  },
  previewCard: {
    aspectRatio: 1,
    borderRadius: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  preview: {
    width: '100%',
    height: '100%',
  },
  actions: {
    gap: Spacing.two,
  },
  button: {
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    color: '#ffffff',
  },
  pressed: {
    opacity: 0.7,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  errorCard: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  errorText: {
    color: '#b00020',
  },
  results: {
    gap: Spacing.two,
  },
  resultsHeading: {
    marginTop: Spacing.two,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  resultText: {
    flex: 1,
    gap: Spacing.half,
  },
  scientificName: {
    fontStyle: 'italic',
  },
  scoreTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: Spacing.half,
  },
  scoreFill: {
    height: '100%',
    borderRadius: 2,
  },
  scoreValue: {
    minWidth: 56,
    textAlign: 'right',
  },
});
