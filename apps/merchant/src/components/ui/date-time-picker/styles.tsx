import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const dateTimePickerStyle = tva({
  base: '',
});

export const dateTimePickerTriggerStyle = tva({
  base: 'border border-border rounded flex-row items-center overflow-hidden data-[hover=true]:border-primary/80 data-[focus=true]:border-primary/80 data-[disabled=true]:opacity-40 data-[disabled=true]:data-[hover=true]:border-border/80',
  variants: {
    size: {
      xl: 'min-h-12',
      lg: 'min-h-11',
      md: 'min-h-10',
      sm: 'min-h-9',
    },
    variant: {
      // Ours: the same field as Input "plain" (white, resting shadow, strong border on focus).
      plain:
        'min-h-[52px] gap-3 rounded-lg border-[1.5px] border-transparent bg-card px-3.5 shadow-rest data-[focus=true]:border-2 data-[focus=true]:border-strong data-[invalid=true]:border-2 data-[invalid=true]:border-rose-foreground',
      // Ours: the same field as Input "field", inside white cards (19b date of birth).
      field:
        'min-h-[52px] gap-3 rounded-lg border-[1.5px] border-transparent bg-field px-3.5 data-[focus=true]:border-2 data-[focus=true]:border-strong data-[invalid=true]:border-2 data-[invalid=true]:border-rose-foreground',
      // Ours: the round calendar button beside a section label (22, 29). Holds only an icon.
      icon: 'h-11 min-h-11 w-11 justify-center rounded-full border-transparent bg-tonal',
      underlined:
        'border-0 border-b rounded-none data-[hover=true]:border-primary/80 data-[focus=true]:border-primary/80 data-[focus=true]:web:shadow-[inset_0_-1px_0_0] data-[focus=true]:web:shadow-primary/80 data-[invalid=true]:border-destructive data-[invalid=true]:web:shadow-destructive',
      outline:
        'data-[focus=true]:border-primary/80 data-[focus=true]:web:shadow-[inset_0_0_0_1px] data-[focus=true]:data-[hover=true]:web:shadow-primary/80 data-[invalid=true]:web:shadow-[inset_0_0_0_1px] data-[invalid=true]:border-destructive data-[invalid=true]:web:shadow-destructive data-[invalid=true]:data-[hover=true]:border-destructive',
      rounded:
        'rounded-full data-[focus=true]:border-primary/80 data-[focus=true]:web:shadow-[inset_0_0_0_1px] data-[focus=true]:web:shadow-primary/80 data-[invalid=true]:border-destructive data-[invalid=true]:web:shadow-destructive',
    },
  },
});

export const dateTimePickerInputStyle = tva({
  base: 'px-3 placeholder:text-muted-foreground web:w-full h-full text-foreground/90 pointer-events-none web:outline-none ios:leading-[0px] py-0',
  parentVariants: {
    size: {
      xl: 'text-xl',
      lg: 'text-lg',
      md: 'text-base',
      sm: 'text-sm',
    },
    variant: {
      plain: 'px-0 text-[16px] text-foreground',
      field: 'px-0 text-[16px] text-foreground',
      icon: 'hidden',
      underlined: 'px-0',
      outline: '',
      rounded: 'px-4',
    },
  },
});

export const dateTimePickerIconStyle = tva({
  base: 'text-muted-foreground fill-none',
  parentVariants: {
    size: {
      '2xs': 'h-3 w-3',
      'xs': 'h-3.5 w-3.5',
      'sm': 'h-4 w-4',
      'md': 'h-[18px] w-[18px]',
      'lg': 'h-5 w-5',
      'xl': 'h-6 w-6',
    },
  },
});
