import React from 'react';

import { Pencil } from '@/components/icons';
import { Button, ButtonIcon } from '@/components/ui/button';
import { HIT_SLOP } from '@/components/ui/pressable-scale';

// The round tonal pencil: it opens an editor (DESIGN.md "Pencil vs chevron").
// md (40pt) sits in a card's top-right corner; sm (32pt) at the end of a row.
// Both reach 44pt with HIT_SLOP.
function EditButton({
  label,
  onPress,
  size = 'md',
  disabled,
  className,
}: {
  label: string;
  onPress: () => void;
  size?: 'md' | 'sm';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Button
      variant="tonal"
      size="icon"
      hitSlop={HIT_SLOP}
      accessibilityLabel={label}
      onPress={onPress}
      isDisabled={disabled}
      className={`${size === 'md' ? 'h-10 w-10' : 'h-8 w-8'} ${className ?? ''}`}
    >
      <ButtonIcon as={Pencil} />
    </Button>
  );
}

export { EditButton };
