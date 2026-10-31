import { tva, type VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import React from 'react';
import { View } from 'react-native';

const iconTileStyle = tva({
  base: 'items-center justify-center rounded-full',
  variants: {
    tone: {
      peach: 'bg-peach',
      mint: 'bg-mint',
      sky: 'bg-sky',
      lilac: 'bg-lilac',
      butter: 'bg-butter',
      rose: 'bg-rose',
    },
    size: {
      md: 'h-[42px] w-[42px]',
      sm: 'h-9 w-9',
    },
  },
});

type IconTileProps = React.ComponentProps<typeof View> &
  VariantProps<typeof iconTileStyle>;

function IconTile({ tone = 'peach', size = 'md', className, ...props }: IconTileProps) {
  return <View className={iconTileStyle({ tone, size, class: className })} {...props} />;
}

const iconTileForeground = {
  peach: 'text-peach-foreground',
  mint: 'text-mint-foreground',
  sky: 'text-sky-foreground',
  lilac: 'text-lilac-foreground',
  butter: 'text-butter-foreground',
  rose: 'text-rose-foreground',
} as const;

export { IconTile, iconTileForeground };
