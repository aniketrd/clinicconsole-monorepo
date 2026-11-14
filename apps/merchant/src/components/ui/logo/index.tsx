import { Image } from 'expo-image';
import React from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';

// The banyan mark (17 KB WebP), always on a tint tile; never recoloured and
// never on a dark ground. The full app icon is for the launcher only.
const MARK = require('@/assets/images/arogyasetu-mark.webp');

// The mark fills its tile and is clipped to the tile's corners (logo README:
// r-sm at small sizes, 26px at 104px).
const TILE_SIZES = {
  // Auth headers (04*): a round 36px mark.
  mini: { tile: 'h-9 w-9 rounded-full', image: 36 },
  sm: { tile: 'h-10 w-10 rounded-sm', image: 40 },
  lg: { tile: 'h-[72px] w-[72px] rounded-[18px]', image: 72 },
  xl: { tile: 'h-[104px] w-[104px] rounded-[26px] shadow-rest', image: 104 },
} as const;

function LogoMark({ size = 'sm' }: { size?: keyof typeof TILE_SIZES }) {
  const { tile, image } = TILE_SIZES[size];
  return (
    <View className={`items-center justify-center overflow-hidden bg-tint ${tile}`}>
      <Image
        source={MARK}
        style={{ width: image, height: image }}
        contentFit="cover"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

// "ArogyaSetu" is set in type, followed by the STAFF pill (tint-strong). The
// pill is part of the brand, so it stays in English in every language. The
// splash and sign-in sizes set the name in strong.
const NAME_VARIANTS = { header: 'section', auth: 'brand', splash: 'splash-name' } as const;

function Wordmark({ size = 'header' }: { size?: keyof typeof NAME_VARIANTS }) {
  const splash = size === 'splash';
  return (
    <View className="flex-row items-center gap-2" accessibilityRole="header">
      <Text variant={NAME_VARIANTS[size]} maxFontSizeMultiplier={1.3} className={size === 'header' ? '' : 'text-strong'}>
        ArogyaSetu
      </Text>
      <View
        className={`justify-center rounded-full bg-tint-strong ${
          splash ? 'h-[26px] px-2.5' : 'h-6 px-[9px]'
        }`}
      >
        <Text variant="staff-pill" className="text-foreground">
          STAFF
        </Text>
      </View>
    </View>
  );
}

export { LogoMark, Wordmark };
