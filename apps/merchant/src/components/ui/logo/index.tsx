import { Image } from 'expo-image';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';

// The Clinic Console mark (tree and stethoscope, without the script name) on a
// transparent ground, so it sits in the page like the splash's mark rather than
// on a tile. Never recoloured and never on a dark ground. The full app icon,
// with the name, is for the launcher only.
const MARK = require('@/assets/images/splash-mark.png');

const MARK_SIZES = { mini: 36, sm: 40, lg: 72, xl: 104 } as const;

function LogoMark({ size = 'sm' }: { size?: keyof typeof MARK_SIZES | number }) {
  const px = typeof size === 'number' ? size : MARK_SIZES[size];
  return (
    <Image
      source={MARK}
      style={{ width: px, height: px }}
      contentFit="contain"
      accessibilityIgnoresInvertColors
    />
  );
}

// The name is the script "ClinicConsole" lettering from the app icon, used as
// an image (it isn't a font), so it reads the same in every language. Heights
// sit on the old type sizes: header ~ section, auth ~ brand, splash ~ the
// splash's 250pt-wide lockup.
const NAME = require('@/assets/images/clinicconsole-wordmark.png');
const NAME_RATIO = 789 / 137;
const NAME_HEIGHTS = { header: 24, auth: 32, splash: 43 } as const;

function Wordmark({ size = 'header' }: { size?: keyof typeof NAME_HEIGHTS }) {
  const height = NAME_HEIGHTS[size];
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Clinic Console">
      <Image
        source={NAME}
        style={{ width: Math.round(height * NAME_RATIO), height }}
        contentFit="contain"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

// The tagline under the name, in quotes and italic: one component so the splash
// and sign-in always match.
function Tagline({ maxWidth = 280 }: { maxWidth?: number }) {
  const { t } = useTranslation();
  return (
    <Text variant="tagline" className="text-center text-muted-foreground" style={{ maxWidth }}>
      {t('splash.tagline')}
    </Text>
  );
}

export { LogoMark, Tagline, Wordmark };
