import { Ionicons } from '@expo/vector-icons';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import type { Driver } from '@/types';

interface DriverPickerModalProps {
  visible: boolean;
  loading: boolean;
  error: Error | null;
  drivers: Driver[];
  favoriteDriverId: string | null;
  onSelect: (driverId: string) => void;
  onClose: () => void;
}

export function DriverPickerModal({
  visible,
  loading,
  error,
  drivers,
  favoriteDriverId,
  onSelect,
  onClose,
}: DriverPickerModalProps) {
  const { colors, styles } = useThemeStyles(createStyles);

  return (
    <Modal visible={visible} transparent animationType='fade' onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Kies je favoriete coureur</Text>

          {loading ? (
            <Text style={styles.bodyText}>Coureurs laden...</Text>
          ) : (
            <FlatList
              data={drivers}
              keyExtractor={(driver) => driver.id}
              ListEmptyComponent={
                <Text style={styles.bodyText}>
                  {error
                    ? 'Coureurs konden niet geladen worden.'
                    : 'Geen coureurs gevonden.'}
                </Text>
              }
              renderItem={({ item }) => (
                <Pressable style={styles.driverOption} onPress={() => onSelect(item.id)}>
                  <Text style={styles.driverOptionText}>
                    {item.name} {item.surname}
                  </Text>
                  {favoriteDriverId === item.id && (
                    <Ionicons name='checkmark' size={22} color={colors.accent} />
                  )}
                </Pressable>
              )}
            />
          )}

          <Pressable style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Sluiten</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.65)',
      padding: 24,
    },
    card: {
      maxHeight: '75%',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      padding: 18,
    },
    title: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '700',
      marginBottom: 14,
    },
    bodyText: {
      color: colors.muted,
      fontSize: 15,
    },
    driverOption: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
    },
    driverOptionText: {
      color: colors.text,
      fontSize: 16,
    },
    closeButton: {
      alignItems: 'center',
      paddingTop: 16,
    },
    closeButtonText: {
      color: colors.accent,
      fontSize: 16,
      fontWeight: '700',
    },
  });
}
