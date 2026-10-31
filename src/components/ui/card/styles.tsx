import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { isWeb } from '@gluestack-ui/utils/nativewind-utils';
const baseStyle = isWeb ? 'flex flex-col relative z-0' : '';

export const cardStyle = tva({
  base: `${baseStyle} flex-col rounded-2xl border-[1.5px] border-border bg-card`,
  variants: {
    size: {
      default: 'gap-3 p-4',
      sm: 'gap-2 p-2.5',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});
