import { ReactNode } from 'react';
import { Flex, Typography } from 'antd';

interface PageHeaderProps {
  title: string;
  actions?: ReactNode;
}

export default function PageHeader({ title, actions = null }: PageHeaderProps) {
  return (
    <Flex align="center" justify="space-between" className="page-header">
      <Typography.Title level={3} className="page-title">
        {title}
      </Typography.Title>
      {actions}
    </Flex>
  );
}
