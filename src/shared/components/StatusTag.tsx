import { Badge, Tag } from 'antd';
import { STATUS_COLORS } from '../constants/appConstants';

interface StatusTagProps {
  value: string;
  mode?: 'tag' | 'badge';
}

export default function StatusTag({ value, mode = 'tag' }: StatusTagProps) {
  const color = STATUS_COLORS[value] ?? 'default';
  const label = value.replace(/_/g, ' ');

  if (mode === 'badge') {
    return <Badge color={color} text={label} />;
  }

  return <Tag color={color}>{label}</Tag>;
}
