import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { Icon, T } from '@/ui/parts';
import { useUI } from '@/ui/ui';

/*
 * Premium's look, ready for when Premium arrives (planned, not shown anywhere yet). It takes the palm leaf's gold
 * rather than the accent, so a Premium mark reads the same whichever accent someone picks. Its words go through
 * tr() when it is used, like every other label.
 */

/** The small gold tag beside a Premium feature's name. */
export function PremiumBadge({ label, style }: { label: string; style?: StyleProp<ViewStyle> }) {
  const { c } = useUI();
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: c.premium },
        style,
      ]}>
      <Icon name="star" size={12} color={c.onPremium} fill />
      <T v="labelM" color={c.onPremium}>
        {label}
      </T>
    </View>
  );
}

/** A card for a Premium feature or offer: a gold wash and edge, with the badge at its head. */
export function PremiumCard({ badge, title, children, style }: { badge: string; title: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useUI();
  return (
    <View style={[{ borderRadius: 20, borderWidth: 1, borderColor: c.premium, backgroundColor: c.premiumSoft, padding: 18, gap: 8 }, style]}>
      <PremiumBadge label={badge} />
      <T v="title">{title}</T>
      {children}
    </View>
  );
}
