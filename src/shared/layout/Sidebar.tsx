import {
  AuditOutlined,
  BarChartOutlined,
  DashboardOutlined,
  DollarOutlined,
  FileTextOutlined,
  InboxOutlined,
  LogoutOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined
} from '@ant-design/icons';
import { App, Button, Layout, Menu, type MenuProps } from 'antd';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { notifyApiError } from '../utils/apiErrors';

const { Sider } = Layout;

const items: MenuProps['items'] = [
  { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/clients', icon: <UserOutlined />, label: 'Clients' },
  { key: '/inventory', icon: <InboxOutlined />, label: 'Inventory' },
  { key: '/workers', icon: <TeamOutlined />, label: 'Workers & Salaries' },
  { key: '/purchase-orders', icon: <ShoppingCartOutlined />, label: 'Purchase Orders' },
  { key: '/receipts', icon: <FileTextOutlined />, label: 'Receipts' },
  { key: '/manufacturing', icon: <AuditOutlined />, label: 'Manufacturing' },
  { key: '/revenue', icon: <DollarOutlined />, label: 'Revenue' },
  { key: '/expenses', icon: <WalletOutlined />, label: 'Expenses' },
  { key: '/reports', icon: <BarChartOutlined />, label: 'Profit Reports' }
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { notification } = App.useApp();
  const { signOut } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      notifyApiError(notification, error);
    } finally {
      setIsLoggingOut(false);
    }
  };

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
      <div className="sidebar-footer">
        <Button block icon={<LogoutOutlined />} loading={isLoggingOut} onClick={handleLogout} aria-label="Logout">
          Logout
        </Button>
      </div>
    </Sider>
  );
}
