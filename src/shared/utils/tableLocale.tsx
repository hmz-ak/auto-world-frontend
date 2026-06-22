import { Empty } from 'antd';

export function tableLocale(description: string) {
  return {
    emptyText: <Empty description={description} />
  };
}
