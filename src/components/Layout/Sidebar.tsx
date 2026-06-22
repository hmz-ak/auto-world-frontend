import {
  AuditOutlined,
  BarChartOutlined,
  DashboardOutlined,
  DollarOutlined,
  FileTextOutlined,
  InboxOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
  WalletOutlined
} from '@ant-design/icons';
import { Layout, Menu, type MenuProps } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';

const { Sider } = Layout;

const items: MenuProps['items'] = [
  { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/inventory', icon: <InboxOutlined />, label: 'Inventory' },
  { key: '/workers', icon: <TeamOutlined />, label: 'Workers & Salaries' },
  { key: '/purchase-orders', icon: <ShoppingCartOutlined />, label: 'Purchase Orders' },
  { key: '/receipts', icon: <FileTextOutlined />, label: 'Receipts' },
  { key: '/audit', icon: <AuditOutlined />, label: 'Audit' },
  { key: '/revenue', icon: <DollarOutlined />, label: 'Revenue' },
  { key: '/expenses', icon: <WalletOutlined />, label: 'Expenses' },
  { key: '/reports', icon: <BarChartOutlined />, label: 'Profit Reports' }
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <Sider breakpoint="lg" collapsedWidth="0">
      <div className="app-logo">Auto World</div>
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[location.pathname]}
        items={items}
        onClick={({ key }) => navigate(key)}
      />
    </Sider>
  );
}
