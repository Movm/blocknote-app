import { View, Text, StyleSheet } from 'react-native';

import { colors } from '../../theme/colors';
import { useEditorBridgeStore } from '../../stores/editorBridgeStore';

export function GuestBanner() {
  const isGuest = useEditorBridgeStore((s) => s.isGuest);
  const guestName = useEditorBridgeStore((s) => s.guestName);
  const canEdit = useEditorBridgeStore((s) => s.canEdit);

  if (!isGuest) return null;

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>
        {canEdit ? 'You are editing' : 'You are viewing'} as guest
        {guestName ? ` (${guestName})` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.primary[100],
    paddingVertical: 6,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  text: {
    fontSize: 13,
    color: colors.primary[800],
  },
});
