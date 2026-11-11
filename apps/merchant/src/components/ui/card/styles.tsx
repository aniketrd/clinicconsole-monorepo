import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { isWeb } from '@gluestack-ui/utils/nativewind-utils';
const baseStyle = isWeb ? 'flex flex-col relative z-0' : '';

export const cardStyle = tva({
  // Cards are white with a shadow, never a border. focus lifts the few
  // things that need attention: session cards, now serving, the token slip.
  base: `${baseStyle} flex-col rounded-2xl bg-card`,
  variants: {
    variant: {
      rest: 'shadow-rest',
      focus: 'shadow-card',
      // The invite card on 05b: tint fill, no shadow.
      tint: 'bg-tint',
    },
    size: {
      default: 'gap-3 p-4',
      sm: 'gap-2 p-2.5',
    },
  },
  defaultVariants: {
    variant: 'rest',
    size: 'default',
  },
});
