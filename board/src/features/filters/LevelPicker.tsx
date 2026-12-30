import { type LevelCode, LEVELS } from '../../data/levels';
import { MultiPicker, type Option } from '../../ui/MultiPicker';

const OPTIONS: Option<LevelCode>[] = LEVELS.map((level) => ({
  value: level.code,
  label: level.name,
  hint: level.asam ?? undefined,
}));

export function LevelPicker({
  selected,
  onChange,
}: {
  selected: LevelCode[];
  onChange: (levels: LevelCode[]) => void;
}) {
  return (
    <MultiPicker label="Level of care" options={OPTIONS} selected={selected} onChange={onChange} />
  );
}
