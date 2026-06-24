import { Badge, Tag } from 'antd';
import { STATUS_COLORS } from '../constants/appConstants';
import { formatEnumLabel } from '../utils/formatters';

interface StatusTagProps {
  value: string;
  mode?: 'tag' | 'badge';
}

export default function StatusTag({ value, mode = 'tag' }: StatusTagProps) {
  const color = STATUS_COLORS[value] ?? 'default';
  const label = formatEnumLabel(value);

  if (mode === 'badge') {
    return <Badge color={color} text={label} />;
  }

  return <Tag color={color}>{label}</Tag>;
}
